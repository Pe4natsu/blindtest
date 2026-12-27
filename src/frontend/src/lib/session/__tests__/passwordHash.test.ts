import { afterEach, describe, expect, it, vi } from 'vitest'
import { hashPassword, matchesHash } from '../passwordHash'

afterEach(() => vi.unstubAllGlobals())

describe('hashPassword', () => {
  it('recognizes the password it was made from, and no other', async () => {
    const saved = JSON.parse(JSON.stringify(await hashPassword('banana')))
    expect(await matchesHash('banana', saved)).toBe(true)
    expect(await matchesHash('Banana', saved)).toBe(false)
    expect(await matchesHash('', saved)).toBe(false)
  })

  it('gives a different hash every time', async () => {
    expect(await hashPassword('banana')).not.toEqual(await hashPassword('banana'))
  })

  it('gives nothing where the browser cannot hash (plain http)', async () => {
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })
    expect(await hashPassword('banana')).toBeNull()
  })
})
