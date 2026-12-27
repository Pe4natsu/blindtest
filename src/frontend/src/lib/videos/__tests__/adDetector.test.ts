import { describe, expect, it } from 'vitest'
import { AdDetector } from '../adDetector'

const [UNSTARTED, PLAYING, BUFFERING] = [-1, 1, 3]

/** Plays `seconds` from a position, polling every 100 ms: was it an ad at the end? */
function play(detector: AdDetector, state: number, from: number, seconds: number, startedAt = 0, speed = 1): boolean {
  let isAd = false
  for (let t = 0; t <= seconds; t += 0.1) isAd = detector.isAd(state, from + t * speed, (startedAt + t) * 1000)
  return isAd
}

describe('AdDetector', () => {
  it('sees an ad, which moves on while the video has not started', () => {
    expect(play(new AdDetector(), UNSTARTED, 0, 1)).toBe(true)
  })

  it.each([0, 1, 42])('never takes a song playing from %i s for an ad', (from) => {
    expect(play(new AdDetector(), PLAYING, from, 10)).toBe(false)
  })

  it('does not take a video that waits or is blocked for an ad', () => {
    expect(play(new AdDetector(), UNSTARTED, 42, 10, 0, 0)).toBe(false)
  })

  it('still sees an ad that the player paused', () => {
    const detector = new AdDetector()
    play(detector, UNSTARTED, 0, 2)
    expect(play(detector, UNSTARTED, 2, 5, 2.1, 0)).toBe(true)
  })

  it('is over as soon as YouTube goes to the song, before it says that it plays', () => {
    const detector = new AdDetector()
    play(detector, UNSTARTED, 0, 6)
    expect(detector.isAd(UNSTARTED, 42, 6100)).toBe(false)
    expect(detector.isAd(BUFFERING, 42, 6120)).toBe(false)
    expect(play(detector, PLAYING, 42, 5, 6.2)).toBe(false)
  })

  it('sees a second ad right after the first', () => {
    const detector = new AdDetector()
    play(detector, UNSTARTED, 0, 15)
    expect(detector.isAd(UNSTARTED, 0, 15_100)).toBe(false)
    expect(play(detector, UNSTARTED, 0, 1, 15.2)).toBe(true)
  })
})
