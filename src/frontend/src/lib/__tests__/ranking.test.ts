import { describe, expect, it } from 'vitest'
import type { PlayerInfo } from '../protocol'
import { rankPlayers } from '../ranking'

function player(name: string, score: number, status: PlayerInfo['status'] = 'idle'): PlayerInfo {
  return { id: name, name, score, status, isHost: false, connected: true }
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
    // Before the last song: a 2, b 2, c 1. Only b and c found it.
    expect(chart([player('a', 2, 'wrong'), player('b', 3, 'found'), player('c', 2, 'found')])).toEqual([
      ['b', 1, 0],
      ['a', 2, -1],
      ['c', 2, 1],
    ])
  })
})
