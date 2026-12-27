import { isCorrect } from './match'
import { urlStartTime } from '../videos/media'
import {
  DEFAULT_SETTINGS,
  MAX_POINTS,
  SETTING_LIMITS,
  cleanName,
  type GameState,
  type Phase,
  type Playback,
  type PlayerInfo,
  type Settings,
} from '../session/protocol'
import { countTitles, pickSongs, titleKey, type Song } from '../songs/songs'

export type SubmitResult = 'correct' | 'wrong' | 'ignored'

/** Answers that arrive just after the timer ends (network delay) are still accepted. */
const LATE_ANSWER_GRACE_MS = 1500
/** The reveal plays the song a bit longer than the guessing snippet. */
const REVEAL_FACTOR = 1.5

interface Round {
  song: Song
  start: number
}

/** The player has nothing left to do for the current song. */
function isDone(player: PlayerInfo): boolean {
  return player.status === 'found' || player.status === 'gaveUp'
}

/** The whole game as plain data, to carry it over a refresh of the host's page. */
export interface GameSnapshot {
  settings: Settings
  songs: Song[]
  players: PlayerInfo[]
  phase: Phase
  rounds: Round[]
  roundIndex: number
  playback: Playback | null
  playCounter: number
  playedAt: number | null
  startedAt: Record<string, number>
  guessStartedAt: number | null
  loadingIds: string[]
  pausedAt: number | null
  pausedMs: number
  canPause: boolean
}

/**
 * The authoritative game, run in the host's browser. It knows nothing about the network:
 * HostSession calls it and broadcasts `publicState()` after every change.
 */
export class HostGame {
  settings: Settings = { ...DEFAULT_SETTINGS }
  private songs: Song[] = []
  private players = new Map<string, PlayerInfo>()
  private phase: Phase = 'lobby'
  private rounds: Round[] = []
  private roundIndex = 0
  private playback: Playback | null = null
  private playCounter = 0
  /** Host clock time of the first play of the current song. */
  private playedAt: number | null = null
  /** When the current song really started, by player id: ads can hold it back. */
  private startedAt: Record<string, number> = {}
  /** When the guessing timer started: once every connected player hears the song. */
  private guessStartedAt: number | null = null
  /** Players whose song stopped to load. The guessing timer stands still meanwhile. */
  private loadingIds: string[] = []
  private pausedAt: number | null = null
  /** Length of the pauses of the current song that are over. */
  private pausedMs = 0
  private canPause = true

  constructor(
    hostId: string,
    hostName: string,
    private readonly clock: () => number = Date.now,
    private readonly random: () => number = Math.random,
  ) {
    this.players.set(hostId, {
      id: hostId,
      name: cleanName(hostName),
      score: 0,
      foundCount: 0,
      status: 'idle',
      isHost: true,
      connected: true,
    })
  }

  get currentPhase(): Phase {
    return this.phase
  }

  get songCount(): number {
    return this.songs.length
  }

  /** How many songs a game can have with the current list and settings. */
  get availableRounds(): number {
    return this.settings.onePerTitle ? countTitles(this.songs) : this.songs.length
  }

  get playerCount(): number {
    return this.players.size
  }

  setSongs(songs: Song[]): void {
    this.songs = songs.slice()
  }

  updateSettings(patch: Partial<Settings>): void {
    const next = { ...this.settings, ...patch }
    for (const [key, [min, max]] of Object.entries(SETTING_LIMITS) as [keyof typeof SETTING_LIMITS, [number, number]][]) {
      const value = Number(next[key])
      next[key] = Number.isFinite(value) ? Math.round(Math.min(max, Math.max(min, value))) : DEFAULT_SETTINGS[key]
    }
    next.onePerTitle = Boolean(next.onePerTitle)
    this.settings = next
  }

  hasPlayer(id: string): boolean {
    return this.players.has(id)
  }

  /** Adds a player, or brings back one who lost their connection (keeping their score). */
  join(id: string, name: string): PlayerInfo {
    const existing = this.players.get(id)
    if (existing) {
      existing.connected = true
      if (!existing.isHost) existing.name = cleanName(name)
      return existing
    }
    const player: PlayerInfo = {
      id,
      name: cleanName(name),
      score: 0,
      foundCount: 0,
      status: 'idle',
      isHost: false,
      connected: true,
    }
    this.players.set(id, player)
    return player
  }

  /** In the lobby a player who leaves is removed; during a game they stay so they can rejoin. */
  disconnect(id: string): void {
    const player = this.players.get(id)
    if (!player || player.isHost) return
    if (this.phase === 'lobby') this.players.delete(id)
    else player.connected = false
    this.loadingIds = this.loadingIds.filter((other) => other !== id)
    this.startTimerIfAllHear()
    this.updatePause()
  }

  start(): boolean {
    if (this.songs.length === 0) return false
    const picked = pickSongs(this.songs, this.settings.rounds, this.settings.onePerTitle, this.random)
    this.rounds = picked.map((song) => ({ song, start: this.chooseStart(song) }))
    // Players who left during the previous game are dropped when a new one starts.
    for (const [id, player] of this.players) {
      if (!player.connected) this.players.delete(id)
      player.score = 0
      player.foundCount = 0
    }
    this.roundIndex = 0
    this.phase = 'round'
    this.resetRound()
    return true
  }

  /** Plays (or replays) the snippet. The guessing timer waits for it to start for everyone. */
  play(): void {
    if (this.phase !== 'round') return
    const round = this.rounds[this.roundIndex]
    this.playback = {
      id: ++this.playCounter,
      url: round.song.url,
      start: round.start,
      seconds: this.settings.snippetSeconds,
      reveal: false,
    }
    this.playedAt ??= this.clock()
    this.loadingIds = []
    this.updatePause()
  }

  /** A player hears the song. Returns whether that started the guessing timer, or let it go on. */
  songStarted(playerId: string, playbackId: number): boolean {
    if (this.phase !== 'round' || this.playback?.id !== playbackId || !this.players.has(playerId)) return false
    this.startedAt[playerId] ??= this.clock()
    this.loadingIds = this.loadingIds.filter((id) => id !== playerId)
    return this.startTimerIfAllHear() || this.updatePause()
  }

  /** The song of a player stopped to load, or goes on. Returns whether that changed the guessing timer. */
  songLoading(playerId: string, playbackId: number, isLoading: boolean): boolean {
    if (this.phase !== 'round' || this.playback?.id !== playbackId || !this.players.has(playerId)) return false
    this.loadingIds = this.loadingIds.filter((id) => id !== playerId)
    if (isLoading) this.loadingIds.push(playerId)
    return this.updatePause()
  }

  /** Lets the guessing timer go on, whatever is still loading, until the next song. */
  endPause(): void {
    this.canPause = false
    this.updatePause()
  }

  /** How long the current pause may still last, the pauses of a song adding up; null when not paused. */
  pauseLeftMs(limitMs: number): number | null {
    return this.pausedAt === null ? null : Math.max(0, limitMs - this.totalPausedMs)
  }

  /** Starts the guessing timer without waiting any longer. */
  startTimer(): void {
    if (this.isWaitingForSong) this.guessStartedAt = this.clock()
  }

  /** How long to keep waiting for the song to start for everyone; null when not waiting. */
  songWaitMs(limitMs: number): number | null {
    if (!this.isWaitingForSong || this.playedAt === null) return null
    return Math.max(0, limitMs - (this.clock() - this.playedAt))
  }

  reveal(): void {
    if (this.phase !== 'round') return
    const round = this.rounds[this.roundIndex]
    this.phase = 'revealed'
    this.playback = {
      id: ++this.playCounter,
      url: round.song.url,
      start: round.start,
      seconds: Math.round(this.settings.snippetSeconds * REVEAL_FACTOR),
      reveal: true,
    }
  }

  next(): void {
    if (this.phase !== 'revealed') return
    if (this.roundIndex + 1 < this.rounds.length) {
      this.roundIndex++
      this.phase = 'round'
      this.resetRound()
    } else {
      this.finish()
    }
  }

  /** Stops the game early. Only the songs played so far count; without any, there is no ranking. */
  end(): void {
    if (this.phase !== 'round' && this.phase !== 'revealed') return
    const isCurrentPlayed = this.phase === 'revealed' || this.playedAt !== null
    this.rounds = this.rounds.slice(0, this.roundIndex + (isCurrentPlayed ? 1 : 0))
    if (this.rounds.length > 0) this.finish()
    else this.backToLobby()
  }

  backToLobby(): void {
    this.phase = 'lobby'
    this.rounds = []
    this.roundIndex = 0
    this.resetRound()
    for (const [id, player] of this.players) {
      if (!player.connected) this.players.delete(id)
      player.score = 0
      player.foundCount = 0
    }
  }

  remainingMs(): number | null {
    if (this.guessStartedAt === null) return null
    return Math.max(0, this.settings.guessSeconds * 1000 - this.elapsedMs)
  }

  submit(playerId: string, text: string): SubmitResult {
    const player = this.players.get(playerId)
    if (!player || this.phase !== 'round' || this.playedAt === null) return 'ignored'
    if (isDone(player) || !text.trim()) return 'ignored'
    const now = this.clock()
    const guessMs = this.settings.guessSeconds * 1000
    const elapsed = this.elapsedMs
    if (elapsed > guessMs + LATE_ANSWER_GRACE_MS) return 'ignored'

    const { song } = this.rounds[this.roundIndex]
    if (isCorrect(text, song.answers, this.settings.maxTypos, this.answersOfOtherTitles(song))) {
      player.points = Math.max(1, MAX_POINTS - Math.floor((elapsed * MAX_POINTS) / guessMs))
      player.score += player.points
      player.foundCount++
      player.status = 'found'
      const heardAt = this.startedAt[playerId] ?? this.guessStartedAt ?? this.playedAt
      player.foundAfterMs = Math.max(0, now - heardAt - this.totalPausedMs)
      this.updatePause()
      return 'correct'
    }
    player.status = 'wrong'
    return 'wrong'
  }

  /** The player stops guessing the current song. */
  giveUp(playerId: string): void {
    const player = this.players.get(playerId)
    if (!player || this.phase !== 'round' || this.playedAt === null || isDone(player)) return
    player.status = 'gaveUp'
    this.startTimerIfAllHear()
    this.updatePause()
  }

  publicState(): GameState {
    const inGame = this.phase !== 'lobby'
    return {
      phase: this.phase,
      players: [...this.players.values()].map((p) => ({ ...p })),
      round: this.phase === 'round' || this.phase === 'revealed' ? this.roundIndex + 1 : 0,
      totalRounds: inGame ? this.rounds.length : Math.min(this.settings.rounds, this.availableRounds),
      settings: { ...this.settings },
      playback: this.playback ? { ...this.playback } : null,
      guessRemainingMs: this.phase === 'round' ? this.remainingMs() : null,
      isTimerPaused: this.phase === 'round' && this.pausedAt !== null,
      isEveryoneDone: this.isEveryoneDone,
      revealedAnswers: this.phase === 'revealed' ? this.rounds[this.roundIndex].song.answers.slice() : null,
    }
  }

  snapshot(): GameSnapshot {
    return {
      settings: this.settings,
      songs: this.songs,
      players: [...this.players.values()],
      phase: this.phase,
      rounds: this.rounds,
      roundIndex: this.roundIndex,
      playback: this.playback,
      playCounter: this.playCounter,
      playedAt: this.playedAt,
      startedAt: this.startedAt,
      guessStartedAt: this.guessStartedAt,
      loadingIds: this.loadingIds,
      pausedAt: this.pausedAt,
      pausedMs: this.pausedMs,
      canPause: this.canPause,
    }
  }

  /** Everyone but the host is disconnected until their browser joins again. */
  restore(snapshot: GameSnapshot): void {
    const { players, ...rest } = structuredClone(snapshot)
    Object.assign(this, rest)
    this.players = new Map(players.map((p) => [p.id, p]))
    for (const player of players) this.disconnect(player.id)
  }

  private get isEveryoneDone(): boolean {
    if (this.phase !== 'round' || this.playedAt === null) return false
    return this.remainingMs() === 0 || [...this.players.values()].every((p) => !p.connected || isDone(p))
  }

  private get isWaitingForSong(): boolean {
    return this.phase === 'round' && this.playedAt !== null && this.guessStartedAt === null
  }

  private get totalPausedMs(): number {
    return this.pausedMs + (this.pausedAt === null ? 0 : this.clock() - this.pausedAt)
  }

  /** Guessing time used so far; 0 while the timer has not started. */
  private get elapsedMs(): number {
    return this.guessStartedAt === null ? 0 : this.clock() - this.guessStartedAt - this.totalPausedMs
  }

  /** Stops the guessing timer while a player still guessing waits for their song to load. */
  private updatePause(): boolean {
    const isHeldBack = (id: string) => id in this.startedAt && !isDone(this.players.get(id)!)
    const isRunning = this.phase === 'round' && this.guessStartedAt !== null && this.remainingMs() !== 0
    const shouldPause = isRunning && this.canPause && this.loadingIds.some(isHeldBack)
    if (shouldPause === (this.pausedAt !== null)) return false
    this.pausedMs = this.totalPausedMs
    this.pausedAt = shouldPause ? this.clock() : null
    return true
  }

  private startTimerIfAllHear(): boolean {
    const isHeldBack = (p: PlayerInfo) => p.connected && !isDone(p) && !(p.id in this.startedAt)
    if (!this.isWaitingForSong || [...this.players.values()].some(isHeldBack)) return false
    this.startTimer()
    return true
  }

  private answersOfOtherTitles(song: Song): string[] {
    const key = titleKey(song)
    return this.songs.filter((s) => titleKey(s) !== key).flatMap((s) => s.answers)
  }

  private finish(): void {
    this.phase = 'ended'
    this.playback = null
    this.guessStartedAt = null
  }

  private resetRound(): void {
    this.playback = null
    this.playedAt = null
    this.startedAt = {}
    this.guessStartedAt = null
    this.loadingIds = []
    this.pausedAt = null
    this.pausedMs = 0
    this.canPause = true
    for (const player of this.players.values()) {
      player.status = 'idle'
      delete player.foundAfterMs
      delete player.points
    }
  }

  private chooseStart(song: Song): number {
    const fixed = song.start ?? urlStartTime(song.url)
    if (fixed !== undefined) return fixed
    return Math.floor(this.random() * (this.settings.maxRandomStart + 1))
  }
}
