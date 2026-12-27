import { LocalSession, type SavedGame } from './localSession'
import { saveSolo } from './savedSession'

/** Playing alone, without any network: songs start by themselves and answers show up on their own. */
export class SoloSession extends LocalSession {
  readonly role = 'solo' as const
  /** Nobody else is kept waiting: leave time for long ads. */
  protected readonly songWaitLimitMs = 60_000

  constructor(saved?: SavedGame) {
    super('solo', 'You', saved)
    this.sync()
    // The time ran out while the page was away.
    if (this.view.state?.guessRemainingMs === 0) this.reveal()
  }

  start(): void {
    super.start()
    this.play()
  }

  next(): void {
    super.next()
    this.play()
  }

  submit(text: string): void {
    super.submit(text)
    if (this.view.state?.players[0].status === 'found') this.reveal()
  }

  leave(): void {
    this.stop()
  }

  protected handleTimeUp(): void {
    this.reveal()
  }

  protected publish(): void {}

  protected save(): void {
    if (!this.closed) saveSolo({ songSource: this.songSource.value, game: this.game.snapshot() })
  }
}
