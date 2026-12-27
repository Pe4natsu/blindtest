import { describe, expect, it } from 'vitest'
import { guessAnswer } from '../videoTitle'

describe('guessAnswer', () => {
  it.each([
    ['86 EIGHTY-SIX - Opening 1 | 3 Pun 29 Byou', '86 EIGHTY-SIX'],
    ['Attack on Titan Opening 6 — My War [1080p 60FPS]', 'Attack on Titan'],
    ['OPENING 12 | BLEACH | chAngE by miwa | VIZ', 'BLEACH'],
    ['BEASTARS Season 2 OP (Clean) | Kaibutsu - YOASOBI | Netflix Anime', 'BEASTARS'],
    ['「Creditless」Konosuba OP / Opening 2「UHD 60FPS」', 'Konosuba'],
    ['ＴＶアニメ『からかい上手の高木さん』ノンクレジットOP「言わないけどね。」／大原ゆい子', 'からかい上手の高木さん'],
  ])('names an opening after its anime: %s', (title, answer) => {
    expect(guessAnswer(title)).toBe(answer)
  })

  it.each([
    ['Rick Astley - Never Gonna Give You Up (Official Video) (4K Remaster)', 'Rick Astley', 'Never Gonna Give You Up'],
    ['BELLAKEO (Video Oficial) - Peso Pluma, Anitta', 'Peso Pluma', 'BELLAKEO'],
    ['Blinding Lights', 'The Weeknd - Topic', 'Blinding Lights'],
    ['Queen – Bohemian Rhapsody (Official Video Remastered)', 'Queen Official', 'Bohemian Rhapsody'],
    ['Artist - Song ft. Someone', 'A label', 'Song'],
  ])('leaves the artist out of a music video: %s', (title, channel, answer) => {
    expect(guessAnswer(title, channel)).toBe(answer)
  })

  it('keeps the whole title rather than nothing', () => {
    expect(guessAnswer('【ALDNOAH ZERO】-OPENING 2')).toBe('【ALDNOAH ZERO】-OPENING 2')
    expect(guessAnswer('(Untitled)')).toBe('(Untitled)')
    expect(guessAnswer('Official Video', 'Someone')).toBe('Official Video')
  })
})
