import { describe, expect, it } from 'vitest'
import { allowedTypos, isCorrect, levenshtein, normalizeAnswer } from '../match'

describe('normalizeAnswer', () => {
  it('ignores case, accents, punctuation and extra spaces', () => {
    expect(normalizeAnswer('  Pokémon: Diamond & Pearl! ')).toBe('pokemon diamond pearl')
    expect(normalizeAnswer('Re:Zero')).toBe('re zero')
  })
})

describe('levenshtein', () => {
  it('counts edits', () => {
    expect(levenshtein('naruto', 'naruto')).toBe(0)
    expect(levenshtein('naruot', 'naruto')).toBe(2)
    expect(levenshtein('', 'abc')).toBe(3)
    expect(levenshtein('kitten', 'sitting')).toBe(3)
  })
})

describe('isCorrect', () => {
  const answers = ['Attack on Titan', 'Shingeki no Kyojin']

  it('accepts any listed answer, case and punctuation insensitive', () => {
    expect(isCorrect('attack on titan', answers, 2)).toBe(true)
    expect(isCorrect('SHINGEKI NO KYOJIN!', answers, 2)).toBe(true)
  })

  it('tolerates a few typos on long titles', () => {
    expect(isCorrect('atack on titan', answers, 2)).toBe(true)
    expect(isCorrect('atack on titn', answers, 2)).toBe(true)
    expect(isCorrect('atck on tita', answers, 2)).toBe(false)
  })

  it('requires short titles to be exact', () => {
    expect(allowedTypos('air', 2)).toBe(0)
    expect(isCorrect('a', ['Air'], 2)).toBe(false)
    expect(isCorrect('86', ['86'], 2)).toBe(true)
    expect(isCorrect('85', ['86'], 2)).toBe(false)
  })

  it('rejects empty answers', () => {
    expect(isCorrect('   ', answers, 2)).toBe(false)
  })
})
