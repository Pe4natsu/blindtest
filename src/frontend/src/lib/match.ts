/** Lowercase, strip accents and punctuation, collapse whitespace. */
export function normalizeAnswer(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/**
 * Number of typos between two strings: a missing, extra or wrong letter, or two neighbours swapped.
 * (Damerau-Levenshtein distance, counted in code points.)
 */
export function countTypos(a: string, b: string): number {
  const s = Array.from(a)
  const t = Array.from(b)
  if (s.length === 0) return t.length
  if (t.length === 0) return s.length
  let beforePrev: number[] = []
  let prev = Array.from({ length: t.length + 1 }, (_, j) => j)
  for (let i = 1; i <= s.length; i++) {
    const curr = [i]
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
      if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) {
        curr[j] = Math.min(curr[j], beforePrev[j - 2] + 1)
      }
    }
    beforePrev = prev
    prev = curr
  }
  return prev[t.length]
}

/**
 * Typos allowed for a given (normalized) answer, capped at `maxTypos`: 2 from 5 characters, 4 from 10.
 * Short titles such as "86" or "Air" must be typed exactly, so "a" does not match "Air".
 */
export function allowedTypos(answer: string, maxTypos: number): number {
  const length = Array.from(answer).length
  if (length < 5) return 0
  return Math.min(maxTypos, length < 10 ? 2 : 4)
}

/**
 * Whether a guess is close enough to one of the accepted answers.
 * With typos, it must not be closer to `otherAnswers` (the other titles of the song list):
 * "Naruto" is a title of its own, not a misspelt "Boruto".
 */
export function isCorrect(guess: string, answers: string[], maxTypos: number, otherAnswers: string[] = []): boolean {
  const g = normalizeAnswer(guess)
  if (!g) return false
  const typos = answers
    .map(normalizeAnswer)
    .filter((target) => target !== '')
    .map((target) => ({ count: countTypos(g, target), allowed: allowedTypos(target, maxTypos) }))
    .filter(({ count, allowed }) => count <= allowed)
    .map(({ count }) => count)
  if (typos.length === 0) return false
  const fewest = Math.min(...typos)
  return fewest === 0 || !otherAnswers.some((other) => countTypos(g, normalizeAnswer(other)) < fewest)
}
