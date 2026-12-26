import type { PlayerInfo } from './protocol'

export interface RankedPlayer {
  player: PlayerInfo
  /** 1-based; players with the same score share a rank. */
  rank: number
  /** Places gained (positive) or lost (negative) on the last song. */
  moved: number
}

/** The final chart. A song is worth one point, so the last answer tells the score before it. */
export function rankPlayers(players: PlayerInfo[]): RankedPlayer[] {
  const before = (p: PlayerInfo) => p.score - (p.status === 'found' ? 1 : 0)
  const rankBy = (score: (p: PlayerInfo) => number, player: PlayerInfo) =>
    players.filter((p) => score(p) > score(player)).length + 1

  return players
    .map((player) => {
      const rank = rankBy((p) => p.score, player)
      return { player, rank, moved: rankBy(before, player) - rank }
    })
    .sort((a, b) => a.rank - b.rank)
}
