import type { PlayerInfo } from '../session/protocol'

export interface RankedPlayer {
  player: PlayerInfo
  /** 1-based; players with the same score share a rank. */
  rank: number
  /** Places gained (positive) or lost (negative) on the last song. */
  moved: number
}

/** The final chart. The points of the last song tell the score before it. */
export function rankPlayers(players: PlayerInfo[]): RankedPlayer[] {
  const before = (p: PlayerInfo) => p.score - (p.points ?? 0)
  const rankBy = (score: (p: PlayerInfo) => number, player: PlayerInfo) =>
    players.filter((p) => score(p) > score(player)).length + 1

  return players
    .map((player) => {
      const rank = rankBy((p) => p.score, player)
      return { player, rank, moved: rankBy(before, player) - rank }
    })
    .sort((a, b) => a.rank - b.rank)
}
