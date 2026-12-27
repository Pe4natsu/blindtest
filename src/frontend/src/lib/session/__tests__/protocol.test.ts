import { describe, expect, it } from 'vitest'
import { MAX_PASSWORD_LENGTH, cleanPassword, parseClientMessage } from '../protocol'

describe('parseClientMessage', () => {
  it('reads the password of a join, ignoring surrounding spaces', () => {
    expect(parseClientMessage({ t: 'join', clientId: 'abc', name: 'Alice', password: ' secret ' })).toEqual({
      t: 'join',
      clientId: 'abc',
      name: 'Alice',
      password: 'secret',
      ticket: '',
    })
  })

  it('keeps the ticket of a returning player', () => {
    expect(parseClientMessage({ t: 'join', clientId: 'abc', name: 'Alice', ticket: 't1' })).toMatchObject({ ticket: 't1' })
    expect(parseClientMessage({ t: 'join', clientId: 'abc', name: 'Alice', ticket: 42 })).toMatchObject({ ticket: '' })
  })

  it('treats a missing or malformed password as none', () => {
    expect(parseClientMessage({ t: 'join', clientId: 'abc', name: 'Alice' })).toMatchObject({ password: '' })
    expect(parseClientMessage({ t: 'join', clientId: 'abc', name: 'Alice', password: 42 })).toMatchObject({
      password: '',
    })
  })

  it('rejects malformed messages', () => {
    expect(parseClientMessage(null)).toBeNull()
    expect(parseClientMessage({ t: 'join', clientId: '', name: 'A' })).toBeNull()
    expect(parseClientMessage({ t: 'join', clientId: 'x'.repeat(65), name: 'A' })).toBeNull()
    expect(parseClientMessage({ t: 'answer', text: 3 })).toBeNull()
    expect(parseClientMessage({ t: 'playing', id: '1' })).toBeNull()
    expect(parseClientMessage({ t: 'loading', id: 1 })).toBeNull()
    expect(parseClientMessage({ t: 'unknown' })).toBeNull()
  })
})

describe('cleanPassword', () => {
  it('limits the length', () => {
    expect(cleanPassword('x'.repeat(100))).toHaveLength(MAX_PASSWORD_LENGTH)
  })
})
