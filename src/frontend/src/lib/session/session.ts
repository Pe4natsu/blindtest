import { Peer, type DataConnection } from 'peerjs'
import { reactive, ref, shallowRef } from 'vue'
import { LocalSession, type BaseSession, type SessionView } from './localSession'
import { hashPassword, matchesHash, type PasswordHash } from './passwordHash'
import {
  cleanPassword,
  parseClientMessage,
  parseHostMessage,
  type ClientMessage,
  type HostMessage,
  type PublicState,
} from './protocol'
import { releaseHost, saveHost, saveLastJoin, type LastJoin, type SavedHost } from './savedSession'
import type { SoloSession } from './soloSession'

export type { SessionView } from './localSession'

type JoinMessage = Extract<ClientMessage, { t: 'join' }>

/** Prefix that keeps our room ids apart from other apps on the public PeerJS server. */
const PEER_ID_PREFIX = 'blindtest-v1-'
const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const ROOM_CODE_LENGTH = 5
const MAX_PLAYERS = 40
const CONNECT_TIMEOUT_MS = 15000
/**
 * PeerJS does not always notice when the other browser goes away (closed tab, phone asleep),
 * so both sides ping every few seconds and give up on a silent connection.
 */
const PING_INTERVAL_MS = 4000
const SILENCE_TIMEOUT_MS = 15000
/** A wrong password is answered after a delay, and each try needs a new connection: guessing is slow. */
const WRONG_PASSWORD_DELAY_MS = 1000
/** After a refresh the PeerJS server may believe for a moment that the room is still taken. */
const REOPEN_ATTEMPTS = 20
const REOPEN_DELAY_MS = 1500
/** How long players keep trying to get back in when the connection drops or the host refreshes. */
const RECONNECT_WINDOW_MS = 40000
const RECONNECT_DELAY_MS = 500
/** The public PeerJS server refuses browsers that connect too often: wait longer after each failure. */
const SERVER_RETRY_MIN_MS = 2000
const SERVER_RETRY_MAX_MS = 60000

export function normalizeRoomCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

function newRoomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(ROOM_CODE_LENGTH))
  return Array.from(bytes, (b) => ROOM_CODE_ALPHABET[b % ROOM_CODE_ALPHABET.length]).join('')
}

/** crypto.randomUUID only exists on https/localhost; getRandomValues works everywhere. */
function randomId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
}

function peerId(roomCode: string): string {
  return PEER_ID_PREFIX + roomCode
}

/** A stable id per browser, so a player who reconnects gets their score back. */
export function clientId(): string {
  const key = 'blindtest.clientId'
  let id = localStorage.getItem(key)
  if (!id) {
    id = randomId()
    localStorage.setItem(key, id)
  }
  return id
}

function describePeerError(type: string, fallback: string): string {
  switch (type) {
    case 'browser-incompatible':
      return 'This browser does not support WebRTC, which the game needs.'
    case 'network':
    case 'server-error':
    case 'socket-error':
    case 'socket-closed':
      return 'Cannot reach the PeerJS server. If your internet works, the server may be limiting your network: try another one (e.g. a phone hotspot) or wait up to an hour.'
    case 'webrtc':
      return 'The peer-to-peer connection failed (some networks block it).'
    default:
      return fallback
  }
}

/** Runs the game in this browser and relays it to the players. */
export class HostSession extends LocalSession {
  readonly role = 'host' as const
  /**
   * Players must give this to join; '' means anyone with the room code can join. Null after a refresh
   * of a protected room: the password itself is not saved, only its hash.
   */
  readonly password = ref<string | null>('')
  /** Null while there is nothing to check a password against after a refresh. */
  readonly passwordHash = shallowRef<PasswordHash | null>(null)
  private peer: Peer | null = null
  private readonly players = new Map<DataConnection, string | null>()
  private readonly lastSeen = new Map<DataConnection, number>()
  private readonly token: string
  /** Proof that a player was already let in, by client id. */
  private readonly tickets: Map<string, string>
  private readonly heartbeat = setInterval(() => this.checkConnections(), PING_INTERVAL_MS)

  /** With `saved`, takes up the room this tab was hosting before a refresh. */
  constructor(name: string, password = '', saved?: SavedHost) {
    super(clientId(), name, saved)
    if (saved?.isLocked) {
      this.password.value = null
      this.passwordHash.value = saved.passwordHash
    } else {
      this.changePassword(password)
    }
    this.token = saved?.token ?? randomId()
    this.tickets = new Map(saved?.tickets)
    this.view.roomCode = saved?.code ?? ''
    this.view.status = 'connecting'
    this.sync()
    this.open(saved ? REOPEN_ATTEMPTS : 3)
  }

  protected get isLocked(): boolean {
    return this.password.value !== ''
  }

  private open(attemptsLeft: number): void {
    const reopened = this.view.roomCode
    const code = reopened || newRoomCode()
    const peer = new Peer(peerId(code), { token: this.token })
    this.peer = peer
    let retryDelay = SERVER_RETRY_MIN_MS
    peer.on('open', () => {
      retryDelay = SERVER_RETRY_MIN_MS
      this.view.roomCode = code
      this.view.status = 'open'
      this.save()
    })
    peer.on('connection', (conn) => this.accept(conn))
    // Losing the signalling server only stops new players from joining: reconnect quietly.
    peer.on('disconnected', () => {
      if (this.closed || peer.destroyed) return
      setTimeout(() => !peer.destroyed && peer.reconnect(), retryDelay)
      retryDelay = Math.min(retryDelay * 2, SERVER_RETRY_MAX_MS)
    })
    peer.on('error', (err) => {
      if (err.type === 'unavailable-id' && attemptsLeft > 1) {
        peer.destroy()
        setTimeout(() => !this.closed && this.open(attemptsLeft - 1), reopened ? REOPEN_DELAY_MS : 0)
        return
      }
      if (err.type === 'peer-unavailable') return
      if (this.view.status === 'connecting' || err.type === 'browser-incompatible') {
        this.view.error = describePeerError(err.type, `Could not open the room (${err.type}).`)
        this.view.status = 'closed'
        peer.destroy()
      }
    })
  }

  private accept(conn: DataConnection): void {
    if (this.closed) {
      conn.on('open', () => this.send(conn, { t: 'closed' }))
      return
    }
    this.players.set(conn, null)
    this.lastSeen.set(conn, Date.now())
    conn.on('data', (raw) => {
      this.lastSeen.set(conn, Date.now())
      this.receive(conn, parseClientMessage(raw))
    })
    conn.on('close', () => this.drop(conn))
    conn.on('error', () => this.drop(conn))
  }

  private receive(conn: DataConnection, msg: ClientMessage | null): void {
    if (!msg) return
    if (msg.t === 'join') {
      if (msg.clientId === this.view.myId) {
        this.send(conn, { t: 'error', message: 'You are already the host of this room in another tab.' })
        return
      }
      const isKnown = msg.ticket !== '' && this.tickets.get(msg.clientId) === msg.ticket
      if (isKnown) this.admit(conn, msg, msg.ticket)
      else if (!this.isLocked || msg.password === this.password.value) this.admit(conn, msg, randomId())
      else if (!msg.password) this.refuse(conn, 'This room is protected by a password.')
      else if (this.password.value === null) void this.checkHash(conn, msg)
      else this.refuse(conn, 'Wrong password.')
    } else if (msg.t === 'answer') {
      const id = this.players.get(conn)
      if (!id) return
      const result = this.game.submit(id, msg.text)
      if (result === 'ignored') return
      this.send(conn, { t: 'result', correct: result === 'correct' })
      this.sync()
    } else if (msg.t === 'giveUp') {
      const id = this.players.get(conn)
      if (!id) return
      this.game.giveUp(id)
      this.sync()
    } else if (msg.t === 'playing') {
      const id = this.players.get(conn)
      if (id) this.markStarted(id, msg.id)
    } else if (msg.t === 'loading') {
      const id = this.players.get(conn)
      if (id) this.markLoading(id, msg.id, msg.isLoading)
    }
  }

  /** After a refresh, the hash is all that is left to check a password against. */
  private async checkHash(conn: DataConnection, msg: JoinMessage): Promise<void> {
    const hash = this.passwordHash.value
    if (!hash) return this.refuse(conn, 'The host has to set the room password again.')
    const isRight = await matchesHash(msg.password, hash)
    if (this.closed || !this.players.has(conn)) return
    if (isRight && this.passwordHash.value === hash) this.admit(conn, msg, randomId())
    else this.refuse(conn, 'Wrong password.')
  }

  private refuse(conn: DataConnection, message: string): void {
    setTimeout(() => {
      this.send(conn, { t: 'error', message, code: 'password' })
      // Give the message time to arrive, then hang up.
      setTimeout(() => {
        this.drop(conn)
        conn.close()
      }, 1000)
    }, WRONG_PASSWORD_DELAY_MS)
  }

  private admit(conn: DataConnection, msg: JoinMessage, ticket: string): void {
    if (!this.game.hasPlayer(msg.clientId) && this.game.playerCount >= MAX_PLAYERS) {
      this.send(conn, { t: 'error', message: 'The room is full.' })
      return
    }
    // Same browser joining again (e.g. a reloaded tab): forget its previous connection.
    for (const [other, id] of this.players) {
      if (other !== conn && id === msg.clientId) {
        this.players.delete(other)
        other.close()
      }
    }
    this.players.set(conn, msg.clientId)
    this.tickets.set(msg.clientId, ticket)
    this.send(conn, { t: 'welcome', ticket })
    this.game.join(msg.clientId, msg.name)
    this.sync()
  }

  private checkConnections(): void {
    const now = Date.now()
    for (const conn of this.players.keys()) {
      if (now - (this.lastSeen.get(conn) ?? now) > SILENCE_TIMEOUT_MS) {
        this.drop(conn)
        conn.close()
      } else {
        this.send(conn, { t: 'ping' })
      }
    }
  }

  private drop(conn: DataConnection): void {
    if (!this.players.has(conn)) return
    const id = this.players.get(conn)
    this.players.delete(conn)
    this.lastSeen.delete(conn)
    if (id) {
      this.game.disconnect(id)
      this.sync()
    }
  }

  private send(conn: DataConnection, msg: HostMessage): void {
    if (conn.open) conn.send(msg)
  }

  protected publish(state: PublicState): void {
    for (const [conn, id] of this.players) if (id) this.send(conn, { t: 'state', state })
  }

  protected save(): void {
    if (!this.view.roomCode || this.closed) return
    saveHost({
      code: this.view.roomCode,
      token: this.token,
      isLocked: this.isLocked,
      passwordHash: this.passwordHash.value,
      songSource: this.songSource.value,
      tickets: [...this.tickets],
      game: this.game.snapshot(),
    })
  }

  /** The host is a player too. */
  giveUp(): void {
    this.game.giveUp(this.view.myId)
    this.sync()
  }

  /** Applies to the next people who join; players already in the room stay. */
  setPassword(password: string): void {
    this.changePassword(password)
    // People who already left need the new password to come back.
    const present = new Set(this.players.values())
    for (const id of this.tickets.keys()) if (!present.has(id)) this.tickets.delete(id)
    this.sync()
  }

  private changePassword(password: string): void {
    const cleaned = cleanPassword(password)
    this.password.value = cleaned
    this.passwordHash.value = null
    if (!cleaned) return
    void hashPassword(cleaned).then((hash) => {
      if (this.password.value !== cleaned) return
      this.passwordHash.value = hash
      this.save()
    })
  }

  get connectedPlayers(): number {
    return [...this.players.values()].filter(Boolean).length
  }

  /** Closes the room for everyone. */
  leave(): void {
    for (const conn of this.players.keys()) this.send(conn, { t: 'closed' })
    this.stop()
    // Give the message time to arrive before hanging up.
    setTimeout(() => this.peer?.destroy(), 500)
  }

  /** The page is going away, maybe for a refresh: players keep trying to reconnect. */
  suspend(): void {
    this.stop()
    this.peer?.destroy()
    releaseHost()
  }

  protected stop(): void {
    super.stop()
    clearInterval(this.heartbeat)
  }
}

/** A player: sends answers to the host and shows the state it receives. */
export class ClientSession implements BaseSession {
  readonly role = 'player' as const
  readonly view: SessionView
  private peer: Peer | null = null
  private conn: DataConnection | null = null
  private feedbackSeq = 0
  private closed = false
  private lastSeen = 0
  private heartbeat: ReturnType<typeof setInterval> | undefined
  private timeout: ReturnType<typeof setTimeout> | undefined
  /** Set while the connection is lost: when to stop trying to get it back. */
  private giveUpAt: number | null = null

  constructor(
    private readonly join: LastJoin,
    private readonly password: string,
  ) {
    this.view = reactive<SessionView>({
      roomCode: normalizeRoomCode(join.code),
      myId: clientId(),
      status: 'connecting',
      error: null,
      errorCode: null,
      state: null,
      stateReceivedAt: 0,
      feedback: null,
    })
    this.connect()
  }

  private connect(): void {
    this.timeout = setTimeout(
      () =>
        this.lose(
          `Could not connect to room ${this.view.roomCode}. The host may be on a network that blocks peer-to-peer connections.`,
        ),
      CONNECT_TIMEOUT_MS,
    )
    if (this.peer?.open) this.dial(this.peer)
    else this.openPeer()
  }

  private openPeer(): void {
    this.peer?.destroy()
    const peer = new Peer()
    this.peer = peer
    peer.on('open', () => this.dial(peer))
    peer.on('error', (err) => {
      // Once connected to the host, the PeerJS server is no longer needed.
      if (this.peer !== peer || this.conn?.open) return
      if (err.type === 'peer-unavailable') this.lose(`Room ${this.view.roomCode} does not exist (or the host closed it).`)
      else this.lose(describePeerError(err.type, `Connection error (${err.type}).`))
    })
  }

  private dial(peer: Peer): void {
    const conn = peer.connect(peerId(this.view.roomCode), { reliable: true, serialization: 'json' })
    this.conn = conn
    // An abandoned attempt can still report events: only listen to the current one.
    const lost = () => {
      if (this.conn === conn) this.lose('Connection to the host lost.')
    }
    conn.on('open', () => {
      if (this.conn !== conn) return
      clearTimeout(this.timeout)
      const { name, ticket } = this.join
      const password = cleanPassword(this.password)
      conn.send({ t: 'join', clientId: this.view.myId, name, password, ticket } satisfies ClientMessage)
      this.lastSeen = Date.now()
      this.heartbeat = setInterval(() => {
        if (Date.now() - this.lastSeen > SILENCE_TIMEOUT_MS) lost()
        else if (conn.open) conn.send({ t: 'ping' } satisfies ClientMessage)
      }, PING_INTERVAL_MS)
    })
    conn.on('data', (raw) => {
      if (this.conn !== conn) return
      this.lastSeen = Date.now()
      this.receive(parseHostMessage(raw))
    })
    conn.on('close', lost)
    conn.on('error', lost)
  }

  private receive(msg: HostMessage | null): void {
    if (!msg) return
    if (msg.t === 'state') {
      this.giveUpAt = null
      this.view.status = 'open'
      this.view.state = msg.state
      this.view.stateReceivedAt = Date.now()
    } else if (msg.t === 'welcome') {
      this.join.ticket = msg.ticket
      saveLastJoin(this.join)
    } else if (msg.t === 'result') {
      this.view.feedback = { correct: msg.correct, seq: ++this.feedbackSeq }
    } else if (msg.t === 'closed') {
      this.fail('The host closed the room.')
    } else if (msg.t === 'error') {
      this.fail(msg.message, msg.code ?? null)
    }
  }

  /** Tries again for a while if we were in the room; otherwise reports the problem. */
  private lose(message: string): void {
    if (this.closed) return
    if (!this.view.state) return this.fail(message)
    this.giveUpAt ??= Date.now() + RECONNECT_WINDOW_MS
    if (Date.now() >= this.giveUpAt) return this.fail('Connection to the host lost.')
    this.view.status = 'reconnecting'
    this.hangUp()
    setTimeout(() => !this.closed && this.connect(), RECONNECT_DELAY_MS)
  }

  private fail(message: string, code: SessionView['errorCode'] = null): void {
    if (this.closed) return
    this.view.error = message
    this.view.errorCode = code
    this.leave()
  }

  private hangUp(): void {
    clearTimeout(this.timeout)
    clearInterval(this.heartbeat)
    const conn = this.conn
    this.conn = null
    conn?.close()
  }

  submit(text: string): void {
    if (this.conn?.open) this.conn.send({ t: 'answer', text } satisfies ClientMessage)
  }

  giveUp(): void {
    if (this.conn?.open) this.conn.send({ t: 'giveUp' } satisfies ClientMessage)
  }

  songStarted(playbackId: number): void {
    if (this.conn?.open) this.conn.send({ t: 'playing', id: playbackId } satisfies ClientMessage)
  }

  songLoading(playbackId: number, isLoading: boolean): void {
    if (this.conn?.open) this.conn.send({ t: 'loading', id: playbackId, isLoading } satisfies ClientMessage)
  }

  leave(): void {
    this.closed = true
    this.view.status = 'closed'
    this.hangUp()
    this.peer?.destroy()
  }
}

export type Session = SoloSession | HostSession | ClientSession
