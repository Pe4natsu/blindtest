import { describe, expect, it } from 'vitest'
import { clampStart, urlStartTime, youtubeId, youtubePlaylistId } from '../media'

describe('youtubeId', () => {
  it('recognises YouTube links', () => {
    for (const url of [
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://youtube.com/watch?v=dQw4w9WgXcQ&t=42',
      'https://m.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://music.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://youtu.be/dQw4w9WgXcQ?si=abc',
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
      'https://www.youtube.com/shorts/dQw4w9WgXcQ',
    ]) {
      expect(youtubeId(url), url).toBe('dQw4w9WgXcQ')
    }
  })

  it('returns null for other links', () => {
    expect(youtubeId('https://example.com/song.mp3')).toBeNull()
    expect(youtubeId('songs/local.mp3')).toBeNull()
    expect(youtubeId('https://www.youtube.com/watch?v=short')).toBeNull()
  })
})

describe('urlStartTime', () => {
  it('reads t and start parameters', () => {
    expect(urlStartTime('https://youtu.be/dQw4w9WgXcQ?t=42')).toBe(42)
    expect(urlStartTime('https://youtu.be/dQw4w9WgXcQ?t=1m30s')).toBe(90)
    expect(urlStartTime('https://www.youtube.com/embed/dQw4w9WgXcQ?start=15')).toBe(15)
    expect(urlStartTime('https://example.com/a.mp3')).toBeUndefined()
  })
})

describe('clampStart', () => {
  it('keeps the snippet inside the media', () => {
    expect(clampStart(80, 85, 10)).toBe(75)
    expect(clampStart(20, 85, 10)).toBe(20)
    expect(clampStart(20, 5, 10)).toBe(0)
    expect(clampStart(20, NaN, 10)).toBe(20)
  })
})

describe('youtubePlaylistId', () => {
  it('reads the playlist of a link', () => {
    for (const url of [
      'https://www.youtube.com/playlist?list=PLabc_-123',
      'https://music.youtube.com/playlist?list=PLabc_-123',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLabc_-123&index=2',
      'https://youtu.be/dQw4w9WgXcQ?list=PLabc_-123',
    ]) {
      expect(youtubePlaylistId(url), url).toBe('PLabc_-123')
    }
  })

  it('refuses anything else', () => {
    expect(youtubePlaylistId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull()
    expect(youtubePlaylistId('https://example.com/playlist?list=PLabc')).toBeNull()
    expect(youtubePlaylistId('PLabc')).toBeNull()
  })
})
