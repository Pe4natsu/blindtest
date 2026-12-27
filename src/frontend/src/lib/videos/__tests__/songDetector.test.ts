import { describe, expect, it } from 'vitest'
import { SongDetector } from '../songDetector'

interface Part {
  from: number
  duration: number
  seconds: number
  isFrozen?: boolean
}

/** Plays the parts one after the other, polling every 200 ms: when is the song detected, in seconds? */
function detectedAt(start: number, parts: Part[], stepMs = 200): number | null {
  const detector = new SongDetector(start, 10)
  let now = 0
  for (const { from, duration, seconds, isFrozen } of parts) {
    for (let t = 0; t < seconds * 1000; t += stepMs, now += stepMs) {
      if (detector.isSong(isFrozen ? from : from + t / 1000, duration, now)) return now / 1000
    }
  }
  return null
}
const song = (from: number): Part => ({ from, duration: 90, seconds: 10 })
const ad = (seconds: number): Part => ({ from: 0, duration: seconds, seconds })

describe('SongDetector', () => {
  it('sees a song without an ad at once', () => {
    expect(detectedAt(42, [song(42)])).toBe(0.2)
    expect(detectedAt(1, [song(1.2)])).toBe(0.2)
  })

  it.each([1, 5, 15, 42])('waits for the end of a 15 s ad when the song starts at %i s', (start) => {
    expect(detectedAt(start, [ad(15), song(start)])).toBeCloseTo(15.2)
  })

  it('waits for the end of several ads', () => {
    expect(detectedAt(5, [ad(6), ad(20), song(5)])).toBeCloseTo(26.2)
  })

  it('copes with a slow background tab, which only polls every second', () => {
    expect(detectedAt(5, [ad(15), song(5)], 1000)).toBe(16)
  })

  it('does not take a song that waits at its start for a playing one', () => {
    expect(detectedAt(42, [{ from: 42, duration: 90, seconds: 15, isFrozen: true }, song(42)])).toBeCloseTo(15.2)
  })

  it('ignores the position left over from the previous song', () => {
    expect(detectedAt(5, [{ from: 47, duration: 90, seconds: 1, isFrozen: true }, ad(15), song(5)])).toBeCloseTo(16.2)
  })
})
