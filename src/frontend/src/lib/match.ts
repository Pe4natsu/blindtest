/** Lowercase, strip accents and punctuation, collapse whitespace. */
export function normalizeAnswer(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/** Edit distance between two strings, counted in code points. */
export function levenshtein(a: string, b: string): number {
  const s = Array.from(a)
  const t = Array.from(b)
  if (s.length === 0) return t.length
  if (t.length === 0) return s.length
  let prev = Array.from({ length: t.length + 1 }, (_, j) => j)
  for (let i = 1; i <= s.length; i++) {
    const curr = [i]
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
    }
    prev = curr
  }
  return prev[t.length]
}

/**
 * Typos allowed for a given (normalized) answer: one per 5 characters, capped at `maxTypos`.
 * Short titles such as "86" or "Air" must be typed exactly, so "a" no longer matches "Air".
 */
export function allowedTypos(answer: string, maxTypos: number): number {
  return Math.min(maxTypos, Math.floor(Array.from(answer).length / 5))
}

export function isCorrect(guess: string, answers: string[], maxTypos: number): boolean {
  const g = normalizeAnswer(guess)
  if (!g) return false
  return answers.some((answer) => {
    const target = normalizeAnswer(answer)
    return target !== '' && levenshtein(g, target) <= allowedTypos(target, maxTypos)
  })
}
