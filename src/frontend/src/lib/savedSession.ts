/**
 * What this tab needs to get back into its room after a refresh. sessionStorage is per tab: it
 * survives a refresh and is gone once the tab is closed.
 */
import type { SavedGame } from './localSession'
import type { PasswordHash } from './passwordHash'

const JOIN_KEY = 'blindtest.lastJoin'
const SOLO_KEY = 'blindtest.solo'
const HOST_KEY = 'blindtest.host'
/** Set when the host's page is unloaded, so that a duplicated tab does not take over a live room. */
const RELEASED_KEY = 'blindtest.hostReleased'

export interface LastJoin {
  code: string
  name: string
  /** Given by the host on the first join: gets the player back in without the password. */
  ticket: string
}

export interface SavedHost extends SavedGame {
  code: string
  /** Proves to the PeerJS server that the room is ours. */
  token: string
  isLocked: boolean
  /** Null if the room is open, or if the password could not be hashed. */
  passwordHash: PasswordHash | null
  tickets: [clientId: string, ticket: string][]
}

function load<T>(key: string): T | null {
  const raw = sessionStorage.getItem(key)
  return raw ? (JSON.parse(raw) as T) : null
}

export function saveLastJoin(join: LastJoin): void {
  sessionStorage.setItem(JOIN_KEY, JSON.stringify(join))
}

export function loadLastJoin(): LastJoin | null {
  return load<LastJoin>(JOIN_KEY)
}

function saveGame(key: string, game: SavedGame): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(game))
  } catch {
    // Storage full (a huge song list): the game goes on, it just can't survive a refresh.
    sessionStorage.removeItem(key)
  }
}

export function saveSolo(game: SavedGame): void {
  saveGame(SOLO_KEY, game)
}

export function loadSolo(): SavedGame | null {
  return load<SavedGame>(SOLO_KEY)
}

export function saveHost(host: SavedHost): void {
  saveGame(HOST_KEY, host)
}

export function releaseHost(): void {
  sessionStorage.setItem(RELEASED_KEY, '1')
}

/** The room this tab was hosting, if its page was refreshed (or closed and reopened). */
export function takeSavedHost(code: string): SavedHost | null {
  const saved = load<SavedHost>(HOST_KEY)
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  const isReleased = sessionStorage.getItem(RELEASED_KEY) !== null || navigation?.type === 'reload'
  sessionStorage.removeItem(RELEASED_KEY)
  sessionStorage.removeItem(HOST_KEY)
  return saved && isReleased && saved.code === code ? saved : null
}

export function clearSavedSession(): void {
  for (const key of [JOIN_KEY, SOLO_KEY, HOST_KEY, RELEASED_KEY]) sessionStorage.removeItem(key)
}
