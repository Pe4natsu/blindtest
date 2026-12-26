import { describe, expect, it } from 'vitest'
import { SongListError, countTitles, parseSongList, pickSongs, type Song } from '../songs'

describe('parseSongList', () => {
  it('reads the full form', () => {
    expect(
      parseSongList({ songs: [{ url: ' https://a/1.mp3 ', answers: ['Naruto'], start: 12 }] }),
    ).toEqual([{ url: 'https://a/1.mp3', answers: ['Naruto'], start: 12 }])
  })

  it('reads the old Flask field names', () => {
    expect(parseSongList({ songs: [{ src: 'https://a/1.mp4', answer: ['A', 'B'] }] })).toEqual([
      { url: 'https://a/1.mp4', answers: ['A', 'B'] },
    ])
  })

  it('reads the shorthand dict, splitting answers on "_"', () => {
    expect(
      parseSongList({
        Naruto: 'https://youtu.be/aaaaaaaaaaa',
        'Attack on Titan_Shingeki no Kyojin': ['https://a/1.mp3', 'https://a/2.mp3'],
      }),
    ).toEqual([
      { url: 'https://youtu.be/aaaaaaaaaaa', answers: ['Naruto'] },
      { url: 'https://a/1.mp3', answers: ['Attack on Titan', 'Shingeki no Kyojin'] },
      { url: 'https://a/2.mp3', answers: ['Attack on Titan', 'Shingeki no Kyojin'] },
    ])
  })

  it('rejects malformed lists', () => {
    expect(() => parseSongList([])).toThrow(SongListError)
    expect(() => parseSongList({ songs: [{ answers: ['x'] }] })).toThrow(/url/)
    expect(() => parseSongList({ songs: [{ url: 'u', answers: [] }] })).toThrow(/answers/)
    expect(() => parseSongList({ songs: [{ url: 'u', answers: ['a'], start: -1 }] })).toThrow(/start/)
    expect(() => parseSongList({ Naruto: 42 })).toThrow(/Naruto/)
  })
})

describe('pickSongs', () => {
  const songs: Song[] = [
    { url: '1', answers: ['Naruto'] },
    { url: '2', answers: ['naruto'] },
    { url: '3', answers: ['One Piece'] },
    { url: '4', answers: ['Bleach'] },
  ]

  it('keeps one song per title when asked', () => {
    expect(countTitles(songs)).toBe(3)
    const picked = pickSongs(songs, 10, true)
    expect(picked).toHaveLength(3)
    expect(new Set(picked.map((s) => s.answers[0].toLowerCase())).size).toBe(3)
  })

  it('limits the number of songs', () => {
    expect(pickSongs(songs, 2, false)).toHaveLength(2)
    expect(pickSongs(songs, 10, false)).toHaveLength(4)
  })
})
