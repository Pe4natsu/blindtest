import { describe, expect, it } from 'vitest'
import { draftProblem, draftToSong, fileNameFor, isBlank, newDraft } from '../songDraft'
import { parseSongList, type Song } from '../songs'

describe('song drafts', () => {
  it('gives back the same songs when nothing is edited', () => {
    const songs: Song[] = [
      { url: 'https://youtu.be/aaaaaaaaaaa', answers: ['Attack on Titan', 'Shingeki no Kyojin'], start: 45 },
      { url: 'https://a/1.mp3', answers: ['Re:Zero / Season_1, part 2'], start: 0 },
      { url: 'https://a/2.mp3', answers: ['Naruto'] },
    ]
    const edited = songs.map((s) => draftToSong(newDraft(s)))
    expect(edited).toEqual(songs)
    expect(parseSongList({ songs: edited })).toEqual(songs)
  })

  it('reads one answer per line and ignores blank lines', () => {
    const draft = { ...newDraft(), url: ' https://a/1.mp3 ', answers: ' Naruto \n\n Naruto Shippuden\n' }
    expect(draftToSong(draft)).toEqual({ url: 'https://a/1.mp3', answers: ['Naruto', 'Naruto Shippuden'] })
  })

  it('says what is missing', () => {
    const valid = newDraft({ url: 'https://a/1.mp3', answers: ['Naruto'], start: 1.5 })
    expect(draftProblem(valid)).toBeNull()
    expect(draftProblem({ ...valid, url: '' })).toMatch(/link/)
    expect(draftProblem({ ...valid, url: 'javascript:alert(1)' })).toMatch(/https/)
    expect(draftProblem({ ...valid, answers: ' \n ' })).toMatch(/answer/)
    expect(draftProblem({ ...valid, start: '1m' })).toMatch(/seconds/)
    expect(draftProblem({ ...valid, start: '-1' })).toMatch(/seconds/)
    expect(isBlank(newDraft())).toBe(true)
    expect(isBlank(valid)).toBe(false)
  })
})

describe('fileNameFor', () => {
  it('reuses the name of the list', () => {
    expect(fileNameFor('my songs.json')).toBe('my songs.json')
    expect(fileNameFor('my songs.json (edited)')).toBe('my songs.json')
    expect(fileNameFor('bundled songs.json')).toBe('songs.json')
    expect(fileNameFor('https://a.example/lists/anime.json?raw=1')).toBe('anime.json')
    expect(fileNameFor('')).toBe('songs.json')
  })
})
