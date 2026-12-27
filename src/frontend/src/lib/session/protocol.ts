/** Messages exchanged between the host's browser and the players' browsers over PeerJS. */

export type Phase = 'lobby' | 'round' | 'revealed' | 'ended'
export type PlayerStatus = 'idle' | 'found' | 'wrong' | 'gaveUp'

/** For a song found in the first third of the timer; one point less for each third after it. */
export const MAX_POINTS = 3

export interface PlayerInfo {
  id: string
  name: string
  score: number
  /** Songs found in this game. */
  foundCount: number
  status: PlayerStatus
  /** Time between the moment the song started for this player and their correct answer. */
  foundAfterMs?: number
  /** Points earned on the current song, once found. */
  points?: number
  isHost: boolean
  connected: boolean
}

export interface Settings {
  rounds: number
  snippetSeconds: number
  guessSeconds: number
  /** A random start time between 0 and this is used for songs without a fixed `start`. */
  maxRandomStart: number
  maxTypos: number
  onePerTitle: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  rounds: 30,
  snippetSeconds: 10,
  guessSeconds: 30,
  maxRandomStart: 60,
  maxTypos: 4,
  onePerTitle: true,
}

export const SETTING_LIMITS: Record<Exclude<keyof Settings, 'onePerTitle'>, [number, number]> = {
  rounds: [1, 500],
  snippetSeconds: [3, 120],
  guessSeconds: [5, 600],
  maxRandomStart: [0, 900],
  maxTypos: [0, 4],
}

/** Something every client must play now. A new `id` means "start playing". */
export interface Playback {
  id: number
  url: string
  start: number
  seconds: number
  reveal: boolean
}

export interface PublicState {
  phase: Phase
  players: PlayerInfo[]
  /** 1-based number of the current song; 0 in the lobby. */
  round: number
  totalRounds: number
  settings: Settings
  playback: Playback | null
  /** Guessing time left when the state was sent; null until the song has started for everyone. */
  guessRemainingMs: number | null
  /** The guessing timer stands still: the song of a player who is still guessing stopped to load. */
  isTimerPaused: boolean
  /** Nobody can answer the current song any more: every connected player found it, gave up or ran out of time. */
  isEveryoneDone: boolean
  /** Accepted answers of the current song, only once it is revealed. */
  revealedAnswers: string[] | null
  /** The room asks for a password to join (the password itself is never sent). */
  locked: boolean
}

/** What the game rules know; the session adds who may join. */
export type GameState = Omit<PublicState, 'locked'>

export type HostMessage =
  | { t: 'state'; state: PublicState }
  | { t: 'result'; correct: boolean }
  | { t: 'welcome'; ticket: string }
  | { t: 'closed' }
  | { t: 'error'; message: string; code?: 'password' }
  | { t: 'ping' }

export type ClientMessage =
  | { t: 'join'; clientId: string; name: string; password: string; ticket: string }
  | { t: 'answer'; text: string }
  | { t: 'giveUp' }
  /** The song of playback `id` has started here: any ad before it is over. */
  | { t: 'playing'; id: number }
  /** The song of playback `id` stopped here to load, or goes on. */
  | { t: 'loading'; id: number; isLoading: boolean }
  | { t: 'ping' }

export const MAX_NAME_LENGTH = 24
export const MAX_ANSWER_LENGTH = 200
export const MAX_PASSWORD_LENGTH = 64

/** Players are other people's browsers: never trust what they send. */
export function parseClientMessage(raw: unknown): ClientMessage | null {
  if (typeof raw !== 'object' || raw === null) return null
  const msg = raw as Record<string, unknown>
  if (msg.t === 'join' && typeof msg.clientId === 'string' && typeof msg.name === 'string') {
    if (msg.clientId.length === 0 || msg.clientId.length > 64) return null
    const password = typeof msg.password === 'string' ? cleanPassword(msg.password) : ''
    const ticket = typeof msg.ticket === 'string' ? msg.ticket.slice(0, 64) : ''
    return { t: 'join', clientId: msg.clientId, name: msg.name, password, ticket }
  }
  if (msg.t === 'answer' && typeof msg.text === 'string') {
    return { t: 'answer', text: msg.text.slice(0, MAX_ANSWER_LENGTH) }
  }
  if (msg.t === 'giveUp') return { t: 'giveUp' }
  if (msg.t === 'playing' && typeof msg.id === 'number') return { t: 'playing', id: msg.id }
  if (msg.t === 'loading' && typeof msg.id === 'number' && typeof msg.isLoading === 'boolean') {
    return { t: 'loading', id: msg.id, isLoading: msg.isLoading }
  }
  if (msg.t === 'ping') return { t: 'ping' }
  return null
}

export function parseHostMessage(raw: unknown): HostMessage | null {
  if (typeof raw !== 'object' || raw === null) return null
  const msg = raw as Record<string, unknown>
  if (msg.t === 'state' && typeof msg.state === 'object' && msg.state !== null) return msg as HostMessage
  if (msg.t === 'result' && typeof msg.correct === 'boolean') return msg as HostMessage
  if (msg.t === 'error' && typeof msg.message === 'string') return msg as HostMessage
  if (msg.t === 'welcome' && typeof msg.ticket === 'string') return msg as HostMessage
  if (msg.t === 'closed') return { t: 'closed' }
  if (msg.t === 'ping') return { t: 'ping' }
  return null
}

/** Spaces around a password are ignored (phone keyboards like to add one). */
export function cleanPassword(password: string): string {
  return password.trim().slice(0, MAX_PASSWORD_LENGTH)
}

export function cleanName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH) || 'Player'
}
