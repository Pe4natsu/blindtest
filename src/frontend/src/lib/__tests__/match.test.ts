import { describe, expect, it } from 'vitest'
import { allowedTypos, countTypos, isCorrect, normalizeAnswer } from '../match'

describe('normalizeAnswer', () => {
  it('ignores case, accents, punctuation and extra spaces', () => {
    expect(normalizeAnswer('  Pokémon: Diamond & Pearl! ')).toBe('pokemon diamond pearl')
    expect(normalizeAnswer('Re:Zero')).toBe('re zero')
  })
})

describe('countTypos', () => {
  it('counts typos', () => {
    expect(countTypos('naruto', 'naruto')).toBe(0)
    expect(countTypos('narto', 'naruto')).toBe(1)
    expect(countTypos('', 'abc')).toBe(3)
    expect(countTypos('kitten', 'sitting')).toBe(3)
  })

  it('counts two swapped letters as one typo', () => {
    expect(countTypos('naruot', 'naruto')).toBe(1)
    expect(countTypos('anruot', 'naruto')).toBe(2)
    expect(countTypos('noraut', 'naruto')).toBe(3)
  })
})

describe('isCorrect', () => {
  const answers = ['Attack on Titan', 'Shingeki no Kyojin']

  it('accepts any listed answer, case and punctuation insensitive', () => {
    expect(isCorrect('attack on titan', answers, 2)).toBe(true)
    expect(isCorrect('SHINGEKI NO KYOJIN!', answers, 2)).toBe(true)
  })

  it('tolerates a few typos on long titles', () => {
    expect(isCorrect('atck on tita', answers, 4)).toBe(true)
    expect(isCorrect('atck n tita', answers, 4)).toBe(true)
    expect(isCorrect('atk n tita', answers, 4)).toBe(false)
  })

  it('allows more typos in longer titles, up to the setting', () => {
    expect([4, 5, 9, 10, 40].map((length) => allowedTypos('x'.repeat(length), 4))).toEqual([0, 2, 2, 4, 4])
    expect([4, 5, 9, 10, 40].map((length) => allowedTypos('x'.repeat(length), 1))).toEqual([0, 1, 1, 1, 1])
    expect(allowedTypos('attack on titan', 0)).toBe(0)
  })

  it('requires short titles to be exact', () => {
    expect(allowedTypos('air', 2)).toBe(0)
    expect(isCorrect('a', ['Air'], 2)).toBe(false)
    expect(isCorrect('86', ['86'], 2)).toBe(true)
    expect(isCorrect('85', ['86'], 2)).toBe(false)
  })

  it('refuses a guess that is closer to another title', () => {
    const others = ['Naruto', 'Dragon Ball', 'NARUTO: Shippuden']
    expect(isCorrect('Naruto', ['Boruto'], 4)).toBe(true)
    expect(isCorrect('Naruto', ['Boruto'], 4, others)).toBe(false)
    expect(isCorrect('Narutto', ['Boruto'], 4, others)).toBe(false)
    expect(isCorrect('Borutto', ['Boruto'], 4, others)).toBe(true)
    expect(isCorrect('Bortuo', ['Boruto'], 4, others)).toBe(true)
  })

  it('accepts an exact answer that another title shares', () => {
    expect(isCorrect('dragon ball', ['Dragon Ball Z', 'Dragon Ball'], 4, ['Dragon Ball'])).toBe(true)
  })

  it('rejects empty answers', () => {
    expect(isCorrect('   ', answers, 2)).toBe(false)
  })
})
