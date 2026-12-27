import { YT_UNSTARTED } from './youtube'

/** Movement that proves something is on: a player that waits, or is blocked, doesn't move. */
const MIN_PROGRESS_S = 0.3

/**
 * Tells when YouTube shows an ad: it then says that the video hasn't started, yet its position
 * moves on. A song always counts as playing, so it is never taken for an ad.
 */
export class AdDetector {
  private last: { position: number; at: number } | null = null
  private progress = 0

  /** To call often. Position in seconds, `at` in ms. */
  isAd(state: number, position: number, at: number): boolean {
    if (state !== YT_UNSTARTED) {
      this.last = null
      this.progress = 0
      return false
    }
    const moved = this.last ? position - this.last.position : 0
    const hasJumped = this.last !== null && (moved < 0 || moved > (at - this.last.at) / 1000 + 1)
    this.progress = hasJumped ? 0 : this.progress + moved
    this.last = { position, at }
    return this.progress >= MIN_PROGRESS_S
  }
}
