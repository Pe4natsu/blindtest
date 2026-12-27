/** Slack for a player that reports a position slightly before the start it was given. */
const START_TOLERANCE_S = 0.3
/** Movement that proves the song is really playing, not just loaded at its start. */
const MIN_PROGRESS_S = 0.1

/**
 * Tells a YouTube song from an ad playing before it. YouTube doesn't say which one is on, but an ad
 * begins at 0 while the song begins at its own start (which must therefore be at least 1 s).
 * An ad that reaches the song's start by playing on is still an ad: only a jump there, or another
 * duration, means that something else began.
 */
export class SongDetector {
  private last: { position: number; duration: number; at: number } | null = null
  /** Position where what is on now began. */
  private beganAt = 0

  constructor(
    private readonly start: number,
    private readonly seconds: number,
  ) {}

  /** To call often while the player plays. Position and duration in seconds, `at` in ms. */
  isSong(position: number, duration: number, at: number): boolean {
    if (!this.isSameVideo(position, duration, at)) this.beganAt = position
    this.last = { position, duration, at }
    return (
      this.beganAt >= this.start - START_TOLERANCE_S &&
      this.beganAt <= this.start + this.seconds &&
      position >= this.beganAt + MIN_PROGRESS_S
    )
  }

  private isSameVideo(position: number, duration: number, at: number): boolean {
    if (!this.last) return false
    const moved = position - this.last.position
    return moved >= 0 && moved <= (at - this.last.at) / 1000 + 1 && Math.abs(duration - this.last.duration) < 1
  }
}
