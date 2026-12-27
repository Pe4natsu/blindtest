import { reactive, shallowRef } from 'vue'
import { HostGame, type GameSnapshot } from '../game/game'
import type { PublicState, Settings } from './protocol'
import type { Song } from '../songs/songs'

export interface SessionView {
  /** '' in solo mode, or while the room is being opened. */
  roomCode: string
  myId: string
  status: 'connecting' | 'open' | 'reconnecting' | 'closed'
  error: string | null
  /** Set when the host refused the password, so the UI can ask for it again. */
  errorCode: 'password' | null
  state: PublicState | null
  /** Local clock time when `state` arrived, to run the countdown between updates. */
  stateReceivedAt: number
  /** Result of my last answer; `seq` changes on every result. */
  feedback: { correct: boolean; seq: number } | null
}

export interface BaseSession {
  readonly role: 'solo' | 'host' | 'player'
  readonly view: SessionView
  submit(text: string): void
  /** The song of this playback has started in this browser. */
  songStarted(playbackId: number): void
  /** The song of this playback stopped in this browser to load, or goes on. */
  songLoading(playbackId: number, isLoading: boolean): void
  leave(): void
}

export interface SavedGame {
  songSource: string
  game: GameSnapshot
}

/** A session whose game runs in this browser: solo, or as the host of a room. */
export abstract class LocalSession implements BaseSession {
  abstract readonly role: 'solo' | 'host'
  readonly view: SessionView
  readonly game: HostGame
  readonly songs = shallowRef<Song[]>([])
  readonly songSource = shallowRef('')
  protected closed = false
  /**
   * The guessing timer waits this long at most for the song to start (after an ad, a slow load...),
   * and then again as long at most when the song stops to load.
   */
  protected readonly songWaitLimitMs: number = 20_000
  private feedbackSeq = 0
  private timer: ReturnType<typeof setTimeout> | undefined

  /** With `saved`, takes up the game this tab was running before a refresh. */
  constructor(myId: string, name: string, saved?: SavedGame) {
    this.game = new HostGame(myId, name)
    if (saved) {
      this.game.restore(saved.game)
      this.songs.value = saved.game.songs
      this.songSource.value = saved.songSource
    }
    this.view = reactive<SessionView>({
      roomCode: '',
      myId,
      status: 'open',
      error: null,
      errorCode: null,
      state: null,
      stateReceivedAt: 0,
      feedback: null,
    })
  }

  abstract leave(): void
  /** Called with every new state. */
  protected abstract publish(state: PublicState): void
  /** Keeps what a refresh of the page needs. */
  protected abstract save(): void

  protected get isLocked(): boolean {
    return false
  }

  /** Shows the game state in this browser and passes it on. */
  sync(): void {
    const state: PublicState = { ...this.game.publicState(), locked: this.isLocked }
    this.view.state = state
    this.view.stateReceivedAt = Date.now()
    this.publish(state)
    clearTimeout(this.timer)
    const wait = this.game.songWaitMs(this.songWaitLimitMs)
    const pauseLeft = this.game.pauseLeftMs(this.songWaitLimitMs)
    const left = state.guessRemainingMs
    if (wait !== null) this.timer = setTimeout(() => this.stopWaiting(), wait)
    else if (pauseLeft !== null) this.timer = setTimeout(() => this.endPause(), pauseLeft)
    else if (left !== null && left > 0) this.timer = setTimeout(() => this.handleTimeUp(), left + 50)
    this.save()
  }

  private stopWaiting(): void {
    this.game.startTimer()
    this.sync()
  }

  private endPause(): void {
    this.game.endPause()
    this.sync()
  }

  /** Re-syncs so that everyone's countdown snaps to zero together. */
  protected handleTimeUp(): void {
    this.sync()
  }

  protected stop(): void {
    this.closed = true
    clearTimeout(this.timer)
    this.view.status = 'closed'
  }

  submit(text: string): void {
    const result = this.game.submit(this.view.myId, text)
    if (result === 'ignored') return
    this.view.feedback = { correct: result === 'correct', seq: ++this.feedbackSeq }
    this.sync()
  }

  songStarted(playbackId: number): void {
    this.markStarted(this.view.myId, playbackId)
  }

  protected markStarted(playerId: string, playbackId: number): void {
    if (this.game.songStarted(playerId, playbackId)) this.sync()
    else this.save()
  }

  songLoading(playbackId: number, isLoading: boolean): void {
    this.markLoading(this.view.myId, playbackId, isLoading)
  }

  protected markLoading(playerId: string, playbackId: number, isLoading: boolean): void {
    if (this.game.songLoading(playerId, playbackId, isLoading)) this.sync()
  }

  setSongs(songs: Song[], source: string): void {
    this.songs.value = songs
    this.songSource.value = source
    this.game.setSongs(songs)
    this.sync()
  }

  updateSettings(patch: Partial<Settings>): void {
    this.game.updateSettings(patch)
    this.sync()
  }

  start(): void {
    if (this.game.start()) this.sync()
  }

  play(): void {
    this.game.play()
    this.sync()
  }

  reveal(): void {
    this.game.reveal()
    this.sync()
  }

  next(): void {
    this.game.next()
    this.sync()
  }

  endGame(): void {
    this.game.end()
    this.sync()
  }

  backToLobby(): void {
    this.game.backToLobby()
    this.sync()
  }
}
