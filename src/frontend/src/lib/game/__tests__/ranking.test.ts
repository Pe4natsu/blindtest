import { describe, expect, it } from 'vitest'
import type { PlayerInfo } from '../../session/protocol'
import { rankPlayers } from '../ranking'

function player(name: string, score: number, points?: number): PlayerInfo {
  return { id: name, name, score, foundCount: 0, status: points ? 'found' : 'idle', points, isHost: false, connected: true }
}

function chart(players: PlayerInfo[]) {
  return rankPlayers(players).map((r) => [r.player.name, r.rank, r.moved])
}

describe('rankPlayers', () => {
  it('sorts by score and shares ranks between equal scores', () => {
    expect(chart([player('a', 1), player('b', 3), player('c', 3), player('d', 0)])).toEqual([
      ['b', 1, 0],
      ['c', 1, 0],
      ['a', 3, 0],
      ['d', 4, 0],
    ])
  })

  it('shows the places won and lost on the last song', () => {
    // Before the last song: a 4, b 4, c 2. Only b and c found it.
    expect(chart([player('a', 4), player('b', 7, 3), player('c', 4, 2)])).toEqual([
      ['b', 1, 0],
      ['a', 2, -1],
      ['c', 2, 1],
    ])
  })
})
