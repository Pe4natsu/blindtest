import { beforeEach, describe, expect, it } from 'vitest'
import { HostGame } from '../game'
import type { Song } from '../../songs/songs'

const SONGS: Song[] = [
  { url: 'https://a/1.mp3', answers: ['Naruto'], start: 5 },
  { url: 'https://a/2.mp3', answers: ['One Piece'], start: 5 },
]

describe('HostGame', () => {
  let time: number
  let game: HostGame

  beforeEach(() => {
    time = 1_000_000
    game = new HostGame('host', 'Host', () => time)
    game.setSongs(SONGS)
    game.updateSettings({ rounds: 2, guessSeconds: 30, snippetSeconds: 10 })
    game.join('p1', 'Alice')
  })

  /** Correct answer of the song being played (the song order is random). */
  function rightAnswer(): string {
    return game.publicState().playback!.url === SONGS[0].url ? 'Naruto' : 'One Piece'
  }

  function hear(...ids: string[]): void {
    for (const id of ids) game.songStarted(id, game.publicState().playback!.id)
  }

  function playForAll(): void {
    game.play()
    hear('host', 'p1')
  }

  function alice() {
    return game.publicState().players.find((p) => p.id === 'p1')!
  }

  it('runs a full game', () => {
    expect(game.start()).toBe(true)
    let s = game.publicState()
    expect(s).toMatchObject({ phase: 'round', round: 1, totalRounds: 2, playback: null, revealedAnswers: null })

    playForAll()
    s = game.publicState()
    expect(s.playback).toMatchObject({ start: 5, seconds: 10, reveal: false })
    expect(s.guessRemainingMs).toBe(30_000)

    game.next() // ignored: the song has not been revealed yet
    expect(game.publicState().round).toBe(1)

    game.reveal()
    s = game.publicState()
    expect(s.phase).toBe('revealed')
    expect(s.playback).toMatchObject({ seconds: 15, reveal: true })
    expect(s.revealedAnswers).toHaveLength(1)

    game.next()
    expect(game.publicState()).toMatchObject({ phase: 'round', round: 2, playback: null })
    game.reveal()
    game.next()
    expect(game.publicState().phase).toBe('ended')
  })

  it('can be ended early, counting only the songs played', () => {
    game.end() // ignored: no game is running
    expect(game.publicState().phase).toBe('lobby')

    game.start()
    playForAll()
    game.submit('p1', rightAnswer())
    game.end()
    expect(game.publicState()).toMatchObject({ phase: 'ended', totalRounds: 1, playback: null, guessRemainingMs: null })
    expect(alice().score).toBe(3)

    game.start()
    playForAll()
    game.reveal()
    game.next()
    game.end() // the second song has not been played
    expect(game.publicState()).toMatchObject({ phase: 'ended', totalRounds: 1 })
  })

  it('carries on from a snapshot after the host refreshes', () => {
    game.start()
    playForAll()
    game.submit('p1', rightAnswer())
    time += 5000
    const snapshot = JSON.parse(JSON.stringify(game.snapshot()))

    game = new HostGame('host', 'Host', () => time)
    game.restore(snapshot)
    expect(alice()).toMatchObject({ score: 3, status: 'found', connected: false })
    expect(game.publicState()).toMatchObject({ phase: 'round', round: 1, totalRounds: 2, guessRemainingMs: 25_000 })
    expect(game.join('p1', 'Alice')).toMatchObject({ score: 3, connected: true })
    game.reveal()
    game.next()
    expect(game.publicState()).toMatchObject({ phase: 'round', round: 2 })
  })

  it('goes back to the lobby when ended before any song', () => {
    game.start()
    game.end()
    expect(game.publicState().phase).toBe('lobby')
    expect(game.start()).toBe(true)
    expect(game.publicState().totalRounds).toBe(2)
  })

  it('scores correct answers once and reports wrong ones', () => {
    game.start()
    expect(game.submit('p1', 'Naruto')).toBe('ignored') // the song has not been played yet

    playForAll()
    time += 2000
    expect(game.submit('p1', 'Bleach')).toBe('wrong')
    expect(alice().status).toBe('wrong')
    expect(game.submit('p1', rightAnswer().toLowerCase())).toBe('correct')
    expect(game.submit('p1', rightAnswer())).toBe('ignored')
    expect(alice()).toMatchObject({ score: 3, status: 'found', foundAfterMs: 2000 })
  })

  it('rejects answers after the timer, with a small grace period', () => {
    game.start()
    playForAll()
    time += 31_000
    expect(game.publicState().guessRemainingMs).toBe(0)
    expect(game.submit('p1', 'Bleach')).toBe('wrong') // still within the grace period
    time += 1_000
    expect(game.submit('p1', rightAnswer())).toBe('ignored')
  })

  it('does not restart the timer on replay', () => {
    game.start()
    playForAll()
    time += 10_000
    playForAll()
    expect(game.publicState().guessRemainingMs).toBe(20_000)
    expect(game.publicState().playback!.id).toBe(2)
  })

  it.each([
    [0, 3],
    [9_999, 3],
    [10_000, 2],
    [19_999, 2],
    [20_000, 1],
    [30_000, 1],
    [31_000, 1], // the grace period
  ])('gives points by thirds of the timer: after %i ms, %i', (elapsed, points) => {
    game.start()
    playForAll()
    time += elapsed
    game.submit('p1', rightAnswer())
    expect(alice()).toMatchObject({ points, score: points, foundCount: 1 })
  })

  it('adds up the points of each song', () => {
    game.start()
    playForAll()
    time += 25_000
    game.submit('p1', rightAnswer())
    game.reveal()
    game.next()
    expect(alice().points).toBeUndefined()
    playForAll()
    game.submit('p1', rightAnswer())
    expect(alice()).toMatchObject({ points: 3, score: 4, foundCount: 2 })
    game.start()
    expect(alice()).toMatchObject({ score: 0, foundCount: 0 })
  })

  it('starts the timer once the song plays for everyone', () => {
    game.start()
    game.play()
    hear('host')
    time += 5000 // Alice gets an ad
    expect(game.publicState().guessRemainingMs).toBeNull()
    expect(game.songWaitMs(20_000)).toBe(15_000)
    game.songStarted('p1', 99) // another playback
    expect(game.publicState().guessRemainingMs).toBeNull()
    hear('p1')
    expect(game.publicState().guessRemainingMs).toBe(30_000)
    expect(game.songWaitMs(20_000)).toBeNull()
  })

  it('does not wait for players who are gone, nor longer than asked', () => {
    game.join('p2', 'Bob')
    game.start()
    game.play()
    hear('host', 'p1')
    game.disconnect('p2')
    expect(game.publicState().guessRemainingMs).toBe(30_000)

    game.reveal()
    game.next()
    game.play()
    time += 25_000
    expect(game.songWaitMs(20_000)).toBe(0)
    game.startTimer()
    expect(game.publicState().guessRemainingMs).toBe(30_000)
  })

  it('accepts answers before the timer starts, timed from the song of that player', () => {
    game.start()
    game.play()
    time += 1000
    hear('p1')
    time += 2000
    expect(game.submit('p1', rightAnswer())).toBe('correct')
    expect(alice().foundAfterMs).toBe(2000)
    game.end() // this song counts: it has been played
    expect(game.publicState()).toMatchObject({ phase: 'ended', totalRounds: 1 })
  })

  it('is done with a song once every connected player found it or gave up', () => {
    const isDone = () => game.publicState().isEveryoneDone
    game.join('p2', 'Bob')
    game.start()
    game.giveUp('p1') // ignored: the song has not been played yet
    expect(alice().status).toBe('idle')
    expect(isDone()).toBe(false)

    playForAll()
    hear('p2')
    game.submit('p1', rightAnswer())
    game.giveUp('p1') // ignored: already found
    expect(alice().status).toBe('found')
    game.submit('host', 'Bleach')
    game.giveUp('host')
    expect(game.submit('host', rightAnswer())).toBe('ignored')
    expect(isDone()).toBe(false)
    game.disconnect('p2')
    expect(isDone()).toBe(true)

    game.reveal()
    expect(isDone()).toBe(false)
    game.next()
    expect(game.publicState().players.map((p) => p.status)).toEqual(['idle', 'idle', 'idle'])
    expect(isDone()).toBe(false)
  })

  it('is done with a song when the time is up', () => {
    game.start()
    playForAll()
    time += 29_000
    expect(game.publicState().isEveryoneDone).toBe(false)
    time += 1000
    expect(game.publicState().isEveryoneDone).toBe(true)
  })

  it('does not wait for the song of a player who gave up', () => {
    game.start()
    game.play()
    hear('host')
    game.giveUp('p1')
    expect(game.publicState().guessRemainingMs).toBe(30_000)
  })

  describe('when a song stops to load', () => {
    const load = (id: string, isLoading: boolean) => game.songLoading(id, game.publicState().playback!.id, isLoading)

    beforeEach(() => {
      game.start()
      playForAll()
      time += 9000
    })

    it('pauses the timer for everyone until it goes on', () => {
      expect(load('p1', true)).toBe(true)
      time += 5000
      expect(game.publicState()).toMatchObject({ guessRemainingMs: 21_000, isTimerPaused: true })
      expect(game.pauseLeftMs(20_000)).toBe(15_000)
      expect(load('host', true)).toBe(false)
      expect(load('p1', false)).toBe(false) // the host's is still loading
      time += 1000
      expect(load('host', false)).toBe(true)
      expect(game.publicState()).toMatchObject({ guessRemainingMs: 21_000, isTimerPaused: false })
      time += 500
      expect(game.submit('p1', rightAnswer())).toBe('correct')
      expect(alice()).toMatchObject({ points: 3, foundAfterMs: 9500 })
    })

    it('adds the pauses of a song up, and stops pausing past the limit', () => {
      load('p1', true)
      time += 12_000
      load('p1', false)
      load('p1', true)
      expect(game.pauseLeftMs(20_000)).toBe(8000)
      game.endPause()
      expect(load('p1', false)).toBe(false)
      expect(load('p1', true)).toBe(false)
      time += 1000
      expect(game.publicState()).toMatchObject({ guessRemainingMs: 20_000, isTimerPaused: false })

      game.reveal()
      game.next()
      playForAll()
      expect(load('p1', true)).toBe(true)
    })

    it.each([
      ['finds it', () => game.submit('p1', rightAnswer())],
      ['gives up', () => game.giveUp('p1')],
      ['leaves', () => game.disconnect('p1')],
      ['gets a replay', () => game.play()],
      ['hears the song again', () => hear('p1')],
    ])('no longer waits for a player who %s', (_, act) => {
      load('p1', true)
      time += 3000
      act()
      expect(game.publicState()).toMatchObject({ guessRemainingMs: 21_000, isTimerPaused: false })
      time += 1000
      expect(game.publicState().guessRemainingMs).toBe(20_000)
    })

    it('ignores another playback, a player who never heard the song, and the end of the time', () => {
      expect(game.songLoading('p1', 99, true)).toBe(false)
      game.join('p2', 'Bob')
      expect(load('p2', true)).toBe(false)
      time += 21_000
      expect(load('p1', true)).toBe(false)
      expect(game.publicState()).toMatchObject({ guessRemainingMs: 0, isEveryoneDone: true })
    })

    it('stays paused over a refresh of the host', () => {
      load('host', true)
      const again = new HostGame('host', 'Host', () => time)
      again.restore(game.snapshot())
      time += 2000
      expect(again.publicState()).toMatchObject({ guessRemainingMs: 21_000, isTimerPaused: true })
    })
  })

  it('keeps disconnected players during a game so they can rejoin', () => {
    game.start()
    playForAll()
    game.submit('p1', rightAnswer())
    game.disconnect('p1')
    expect(alice().connected).toBe(false)
    game.join('p1', 'Alice again')
    expect(alice()).toMatchObject({ connected: true, score: 3, name: 'Alice again' })
  })

  it('removes players who leave the lobby', () => {
    game.disconnect('p1')
    expect(game.playerCount).toBe(1)
  })

  it('resets scores for a new game', () => {
    game.start()
    playForAll()
    game.submit('p1', rightAnswer())
    game.start()
    expect(alice().score).toBe(0)
  })

  it('does not take another title of the list for a misspelling', () => {
    // Two songs of the same title: one accepts more answers, which must not count against the other.
    game.setSongs([
      { url: 'https://a/1.mp3', answers: ['Boruto'] },
      { url: 'https://a/2.mp3', answers: ['Boruto', 'Borutto'] },
      { url: 'https://a/3.mp3', answers: ['Naruto'] },
    ])
    do game.start()
    while (game.snapshot().rounds[0].song.answers[0] !== 'Boruto')
    playForAll()
    expect(game.submit('p1', 'naruto')).toBe('wrong')
    expect(game.submit('p1', 'borutto')).toBe('correct')
  })

  it('clamps settings', () => {
    game.updateSettings({ snippetSeconds: 0, maxTypos: 99, rounds: Number.NaN })
    expect(game.settings).toMatchObject({ snippetSeconds: 3, maxTypos: 4, rounds: 30 })
  })

  it('sends the answers only once the song is revealed', () => {
    game.start()
    playForAll()
    expect(JSON.stringify(game.publicState())).not.toMatch(/Naruto|One Piece/)
    const right = rightAnswer()
    game.reveal()
    expect(game.publicState().revealedAnswers).toEqual([right])
  })
})
