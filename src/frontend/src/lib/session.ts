import { Peer, type DataConnection } from 'peerjs'
import { reactive, ref, shallowRef } from 'vue'
import { HostGame } from './game'
import {
  cleanPassword,
  parseClientMessage,
  parseHostMessage,
  type ClientMessage,
  type HostMessage,
  type PublicState,
  type Settings,
} from './protocol'
import type { Song } from './songs'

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

export interface SessionView {
  roomCode: string
  myId: string
  status: 'connecting' | 'open' | 'closed'
  error: string | null
  /** Set when the host refused the password, so the UI can ask for it again. */
  errorCode: 'password' | null
  state: PublicState | null
  /** Local clock time when `state` arrived, to run the countdown between updates. */
  stateReceivedAt: number
  /** Result of my last answer; `seq` changes on every result. */
  feedback: { correct: boolean; seq: number } | null
}

export function normalizeRoomCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

function newRoomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(ROOM_CODE_LENGTH))
  return Array.from(bytes, (b) => ROOM_CODE_ALPHABET[b % ROOM_CODE_ALPHABET.length]).join('')
}

function peerId(roomCode: string): string {
  return PEER_ID_PREFIX + roomCode
}

/** A stable id per browser, so a player who reconnects gets their score back. */
export function clientId(): string {
  const key = 'blindtest.clientId'
  let id = localStorage.getItem(key)
  if (!id) {
    // crypto.randomUUID only exists on https/localhost; getRandomValues works everywhere.
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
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
      return 'Cannot reach the PeerJS server. Check your internet connection.'
    case 'webrtc':
      return 'The peer-to-peer connection failed (some networks block it).'
    default:
      return fallback
  }
}

interface BaseSession {
  readonly role: 'host' | 'player'
  readonly view: SessionView
  submit(text: string): void
  leave(): void
}

/** Runs the game in this browser and relays it to the players. */
export class HostSession implements BaseSession {
  readonly role = 'host' as const
  readonly view: SessionView
  readonly game: HostGame
  readonly songs = shallowRef<Song[]>([])
  readonly songSource = shallowRef('')
  /** Players must give this to join; '' means anyone with the room code can join. */
  readonly password = ref('')
  private peer: Peer | null = null
  private readonly players = new Map<DataConnection, string | null>()
  private readonly lastSeen = new Map<DataConnection, number>()
  private feedbackSeq = 0
  private closed = false
  private timer: ReturnType<typeof setTimeout> | undefined
  private readonly heartbeat = setInterval(() => this.checkConnections(), PING_INTERVAL_MS)

  constructor(name: string, password = '') {
    const id = clientId()
    this.game = new HostGame(id, name)
    this.password.value = cleanPassword(password)
    this.view = reactive<SessionView>({
      roomCode: '',
      myId: id,
      status: 'connecting',
      error: null,
      errorCode: null,
      state: null,
      stateReceivedAt: 0,
      feedback: null,
    })
    this.sync()
    this.open(3)
  }

  private open(attemptsLeft: number): void {
    const code = newRoomCode()
    const peer = new Peer(peerId(code))
    this.peer = peer
    peer.on('open', () => {
      this.view.roomCode = code
      this.view.status = 'open'
    })
    peer.on('connection', (conn) => this.accept(conn))
    // Losing the signalling server only stops new players from joining: reconnect quietly.
    peer.on('disconnected', () => {
      if (!this.closed && !peer.destroyed) setTimeout(() => !peer.destroyed && peer.reconnect(), 2000)
    })
    peer.on('error', (err) => {
      if (err.type === 'unavailable-id' && attemptsLeft > 1) {
        peer.destroy()
        this.open(attemptsLeft - 1)
        return
      }
      if (err.type === 'peer-unavailable') return
      if (this.view.status === 'connecting' || err.type === 'browser-incompatible') {
        this.view.error = describePeerError(err.type, `Could not open the room (${err.type}).`)
        this.view.status = 'closed'
      }
    })
  }

  private accept(conn: DataConnection): void {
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
      if (this.password.value && msg.password !== this.password.value) {
        const message = msg.password ? 'Wrong password.' : 'This room is protected by a password.'
        setTimeout(() => {
          this.send(conn, { t: 'error', message, code: 'password' })
          // Give the message time to arrive, then hang up.
          setTimeout(() => {
            this.drop(conn)
            conn.close()
          }, 1000)
        }, WRONG_PASSWORD_DELAY_MS)
        return
      }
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
      this.game.join(msg.clientId, msg.name)
      this.sync()
    } else if (msg.t === 'answer') {
      const id = this.players.get(conn)
      if (!id) return
      const result = this.game.submit(id, msg.text)
      if (result === 'ignored') return
      this.send(conn, { t: 'result', correct: result === 'correct' })
      this.sync()
    }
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

  /** Publishes the game state to this browser and every joined player. */
  sync(): void {
    const state: PublicState = { ...this.game.publicState(), locked: this.password.value !== '' }
    this.view.state = state
    this.view.stateReceivedAt = Date.now()
    for (const [conn, id] of this.players) if (id) this.send(conn, { t: 'state', state })
    // Re-sync when the timer ends so everyone's countdown snaps to zero together.
    clearTimeout(this.timer)
    const left = state.guessRemainingMs
    if (left !== null && left > 0) this.timer = setTimeout(() => this.sync(), left + 50)
  }

  submit(text: string): void {
    const result = this.game.submit(this.view.myId, text)
    if (result === 'ignored') return
    this.view.feedback = { correct: result === 'correct', seq: ++this.feedbackSeq }
    this.sync()
  }

  setSongs(songs: Song[], source: string): void {
    this.songs.value = songs
    this.songSource.value = source
    this.game.setSongs(songs)
    this.sync()
  }

  /** Applies to the next people who join; players already in the room stay. */
  setPassword(password: string): void {
    this.password.value = cleanPassword(password)
    this.sync()
  }

  updateSettings(patch: Partial<Settings>): void {
    this.game.updateSettings(patch)
    this.sync()
  }

  start(): void {
    if (this.game.start()) this.sync()
  }

  play(): void {
    this.game.play()
    this.sync()
  }

  reveal(): void {
    this.game.reveal()
    this.sync()
  }

  next(): void {
    this.game.next()
    this.sync()
  }

  endGame(): void {
    this.game.end()
    this.sync()
  }

  backToLobby(): void {
    this.game.backToLobby()
    this.sync()
  }

  get connectedPlayers(): number {
    return [...this.players.values()].filter(Boolean).length
  }

  leave(): void {
    this.closed = true
    clearTimeout(this.timer)
    clearInterval(this.heartbeat)
    this.peer?.destroy()
    this.view.status = 'closed'
  }
}

/** A player: sends answers to the host and shows the state it receives. */
export class ClientSession implements BaseSession {
  readonly role = 'player' as const
  readonly view: SessionView
  readonly name: string
  private readonly peer: Peer
  private conn: DataConnection | null = null
  private feedbackSeq = 0
  private closed = false
  private lastSeen = 0
  private heartbeat: ReturnType<typeof setInterval> | undefined

  constructor(roomCode: string, name: string, password = '') {
    this.name = name
    const code = normalizeRoomCode(roomCode)
    this.view = reactive<SessionView>({
      roomCode: code,
      myId: clientId(),
      status: 'connecting',
      error: null,
      errorCode: null,
      state: null,
      stateReceivedAt: 0,
      feedback: null,
    })

    const timeout = setTimeout(() => {
      if (this.view.status === 'connecting') {
        this.fail(`Could not connect to room ${code}. The host may be on a network that blocks peer-to-peer connections.`)
      }
    }, CONNECT_TIMEOUT_MS)

    this.peer = new Peer()
    this.peer.on('open', () => {
      const conn = this.peer.connect(peerId(code), { reliable: true, serialization: 'json' })
      this.conn = conn
      conn.on('open', () => {
        clearTimeout(timeout)
        this.view.status = 'open'
        conn.send({ t: 'join', clientId: this.view.myId, name, password: cleanPassword(password) } satisfies ClientMessage)
        this.lastSeen = Date.now()
        this.heartbeat = setInterval(() => {
          if (Date.now() - this.lastSeen > SILENCE_TIMEOUT_MS) this.fail('Connection to the host lost.')
          else if (conn.open) conn.send({ t: 'ping' } satisfies ClientMessage)
        }, PING_INTERVAL_MS)
      })
      conn.on('data', (raw) => {
        this.lastSeen = Date.now()
        this.receive(parseHostMessage(raw))
      })
      conn.on('close', () => this.fail('Connection to the host lost.'))
      conn.on('error', () => this.fail('Connection to the host lost.'))
    })
    this.peer.on('error', (err) => {
      clearTimeout(timeout)
      if (err.type === 'peer-unavailable') this.fail(`Room ${code} does not exist (or the host closed it).`)
      else this.fail(describePeerError(err.type, `Connection error (${err.type}).`))
    })
  }

  private receive(msg: HostMessage | null): void {
    if (!msg) return
    if (msg.t === 'state') {
      this.view.state = msg.state
      this.view.stateReceivedAt = Date.now()
    } else if (msg.t === 'result') {
      this.view.feedback = { correct: msg.correct, seq: ++this.feedbackSeq }
    } else if (msg.t === 'error') {
      this.fail(msg.message, msg.code ?? null)
    }
  }

  private fail(message: string, code: SessionView['errorCode'] = null): void {
    if (this.closed) return
    this.closed = true
    clearInterval(this.heartbeat)
    this.view.error = message
    this.view.errorCode = code
    this.view.status = 'closed'
    this.peer.destroy()
  }

  submit(text: string): void {
    if (this.conn?.open) this.conn.send({ t: 'answer', text } satisfies ClientMessage)
  }

  leave(): void {
    this.closed = true
    clearInterval(this.heartbeat)
    this.view.status = 'closed'
    this.peer.destroy()
  }
}

export type Session = HostSession | ClientSession
