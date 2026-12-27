import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SavedGame } from '../localSession'
import { SoloSession } from '../soloSession'

const songs = [
  { url: 'https://a/1.mp3', answers: ['Naruto'], start: 0 },
  { url: 'https://a/2.mp3', answers: ['Naruto Shippuden', 'Naruto'], start: 0 },
]

function hearSong(session: SoloSession): void {
  session.songStarted(session.view.state!.playback!.id)
}

function startGame(): SoloSession {
  const session = new SoloSession()
  session.setSongs(songs, 'test')
  session.start()
  hearSong(session)
  return session
}

describe('SoloSession', () => {
  const storage = new Map<string, string>()

  beforeEach(() => {
    vi.useFakeTimers()
    storage.clear()
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('plays each song by itself and reveals it once found', () => {
    const session = startGame()
    expect(session.view.state).toMatchObject({ phase: 'round', round: 1, playback: { reveal: false } })
    session.submit('bleach')
    expect(session.view.state).toMatchObject({ phase: 'round' })
    session.submit('naruto')
    expect(session.view.state).toMatchObject({ phase: 'revealed', players: [{ score: 3 }] })
    session.next()
    expect(session.view.state).toMatchObject({ phase: 'round', round: 2, playback: { reveal: false } })
    session.reveal()
    session.next()
    expect(session.view.state).toMatchObject({ phase: 'ended', totalRounds: 2, players: [{ score: 3 }] })
  })

  it('reveals the song when the time is up', () => {
    const session = startGame()
    vi.advanceTimersByTime(29_000)
    expect(session.view.state?.phase).toBe('round')
    vi.advanceTimersByTime(1_100)
    expect(session.view.state).toMatchObject({ phase: 'revealed', players: [{ score: 0 }] })
  })

  it('starts the timer with the song, or after a minute', () => {
    const session = startGame()
    session.reveal()
    session.next()
    vi.advanceTimersByTime(40_000) // a long ad
    expect(session.view.state).toMatchObject({ phase: 'round', guessRemainingMs: null })
    hearSong(session)
    expect(session.view.state).toMatchObject({ phase: 'round', guessRemainingMs: 30_000 })
    session.endGame()

    session.start()
    vi.advanceTimersByTime(60_000)
    expect(session.view.state).toMatchObject({ phase: 'round', guessRemainingMs: 30_000 })
  })

  it('pauses the timer while the song loads, a minute at most', () => {
    const session = startGame()
    const { id } = session.view.state!.playback!
    vi.advanceTimersByTime(10_000)
    session.songLoading(id, true)
    vi.advanceTimersByTime(40_000)
    expect(session.view.state).toMatchObject({ phase: 'round', guessRemainingMs: 20_000, isTimerPaused: true })
    session.songLoading(id, false)
    vi.advanceTimersByTime(5000)
    session.songLoading(id, true)
    vi.advanceTimersByTime(20_000)
    expect(session.view.state).toMatchObject({ phase: 'round', guessRemainingMs: 15_000, isTimerPaused: false })
    vi.advanceTimersByTime(15_100)
    expect(session.view.state?.phase).toBe('revealed')
  })

  it('takes a game up again after a refresh, even past the end of the timer', () => {
    startGame().leave()
    const saved = () => JSON.parse(storage.get('blindtest.solo')!) as SavedGame
    vi.advanceTimersByTime(10_000)
    const again = new SoloSession(saved())
    expect(again.view.state).toMatchObject({ phase: 'round', guessRemainingMs: 20_000 })
    again.leave()
    vi.advanceTimersByTime(60_000)
    expect(new SoloSession(saved()).view.state?.phase).toBe('revealed')
  })
})
