/**
 * What this tab needs to get back into its room after a refresh. sessionStorage is per tab: it
 * survives a refresh and is gone once the tab is closed.
 */
import type { GameSnapshot } from './game'

const JOIN_KEY = 'blindtest.lastJoin'
const HOST_KEY = 'blindtest.host'
/** Set when the host's page is unloaded, so that a duplicated tab does not take over a live room. */
const RELEASED_KEY = 'blindtest.hostReleased'

export interface LastJoin {
  code: string
  name: string
  password: string
  /** Given by the host on the first join: gets the player back in even if the password changed. */
  ticket: string
}

export interface SavedHost {
  code: string
  /** Proves to the PeerJS server that the room is ours. */
  token: string
  password: string
  songSource: string
  tickets: [clientId: string, ticket: string][]
  game: GameSnapshot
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

export function saveHost(host: SavedHost): void {
  try {
    sessionStorage.setItem(HOST_KEY, JSON.stringify(host))
  } catch {
    // Storage full (a huge song list): the game goes on, it just can't survive a refresh.
    sessionStorage.removeItem(HOST_KEY)
  }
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
  for (const key of [JOIN_KEY, HOST_KEY, RELEASED_KEY]) sessionStorage.removeItem(key)
}
