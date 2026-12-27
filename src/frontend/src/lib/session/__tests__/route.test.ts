import { describe, expect, it } from 'vitest'
import { roomFromPath, roomPath } from '../route'

describe('roomFromPath', () => {
  it('reads the room code after the site root', () => {
    expect(roomFromPath('/blindtest/K7M2Q', '', '/blindtest/')).toBe('K7M2Q')
    expect(roomFromPath('/blindtest/k7m2q/', '', '/blindtest/')).toBe('K7M2Q')
    expect(roomFromPath('/blindtest/K7M2Q/anything/else', '', '/blindtest/')).toBe('K7M2Q')
    expect(roomFromPath('/K7M2Q', '', '/')).toBe('K7M2Q')
  })

  it('returns "" when there is no room', () => {
    expect(roomFromPath('/blindtest/', '', '/blindtest/')).toBe('')
    expect(roomFromPath('/', '', '/')).toBe('')
    expect(roomFromPath('/blindtest/index.html', '', '/blindtest/')).toBe('')
    expect(roomFromPath('/blindtest/ab', '', '/blindtest/')).toBe('')
    expect(roomFromPath('/other/K7M2Q', '', '/blindtest/')).toBe('')
    expect(roomFromPath('/blindtest/%E0%A4%A', '', '/blindtest/')).toBe('')
  })

  it('still accepts old ?room= links', () => {
    expect(roomFromPath('/blindtest/', '?room=k7m2q', '/blindtest/')).toBe('K7M2Q')
  })
})

describe('roomPath', () => {
  it('builds the room link path', () => {
    expect(roomPath('K7M2Q', '/blindtest/')).toBe('/blindtest/K7M2Q')
    expect(roomPath('K7M2Q', '/')).toBe('/K7M2Q')
  })
})
