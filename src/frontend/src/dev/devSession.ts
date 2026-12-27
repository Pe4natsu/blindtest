import { reactive, ref, shallowRef } from 'vue'
import { HostGame } from '../lib/game/game'
import type { ClientSession, HostSession, Session, SessionView } from '../lib/session/session'
import type { SoloSession } from '../lib/session/soloSession'
import type { Song } from '../lib/songs/songs'

export const STAGES = ['Not played yet', 'Waiting for the song', 'Guessing', 'Timer paused', 'Wrong answer', 'Found', 'Gave up', "Time's up", 'Revealed'] as const
export type Stage = (typeof STAGES)[number]

export const ROLES = ['host', 'player', 'solo'] as const
export type Role = (typeof ROLES)[number]

export interface DevOptions {
  phase: 'lobby' | 'game' | 'results'
  role: Role
  stage: Stage
  playerCount: number
}

export const DEV_SONGS: Song[] = [
  ['Attack on Titan', 'Shingeki no Kyojin', "L'Attaque des Titans"],
  ['Naruto'],
  ['My Hero Academia', 'Boku no Hero Academia'],
  ['That Time I Got Reincarnated as a Slime', 'Tensei shitara Slime Datta Ken'],
  ['Bleach'],
  ['Fullmetal Alchemist: Brotherhood', 'Hagane no Renkinjutsushi'],
  ['Death Note'],
  ['One Piece'],
].map((answers, i) => ({ url: `https://media.example.com/${i + 1}.mp3`, answers, start: i % 2 ? 45 : undefined }))

const NAMES = ['Hana', 'Leo', 'Maximilian the Dauntless', 'Zoe', 'Sam', 'Aya', 'Noor', 'Tom', 'Mei', 'Ravi', 'Lou', 'Ines']
export const MAX_DEV_PLAYERS = NAMES.length

/** 30 s of silence, so that the player runs without the network and without noise. */
function silentSong(): string {
  const rate = 8000
  const size = rate * 30
  const header = new DataView(new ArrayBuffer(44))
  const text = (at: number, value: string) => [...value].forEach((c, i) => header.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  header.setUint32(4, 36 + size, true)
  text(8, 'WAVEfmt ')
  header.setUint32(16, 16, true)
  header.setUint16(20, 1, true)
  header.setUint16(22, 1, true)
  header.setUint32(24, rate, true)
  header.setUint32(28, rate, true)
  header.setUint16(32, 1, true)
  header.setUint16(34, 8, true)
  text(36, 'data')
  header.setUint32(40, size, true)
  return URL.createObjectURL(new Blob([header, new Uint8Array(size).fill(128)], { type: 'audio/wav' }))
}
const silence = silentSong()

/** A session that looks real but has no network: the actual game rules, with players who are not there. */
export function createDevSession({ phase, role, stage, playerCount }: DevOptions): Session {
  let now = 0 // The clock only moves when told to, so the timer stays still while you work.
  const isSolo = role === 'solo'
  const ids = NAMES.slice(0, isSolo ? 1 : playerCount).map((_, i) => `player-${i}`)
  const game = new HostGame(ids[0], NAMES[0], () => now)
  ids.slice(1).forEach((id, i) => game.join(id, NAMES[i + 1]))
  const myId = role === 'player' ? ids[1] : ids[0]

  const songs = shallowRef<Song[]>([])
  const songSource = shallowRef('')
  const password = ref('')
  const view = reactive<SessionView>({
    roomCode: isSolo ? '' : 'K7M2Q',
    myId,
    status: 'open',
    error: null,
    errorCode: null,
    state: null,
    stateReceivedAt: Number.MAX_SAFE_INTEGER, // "just now", forever: see useCountdown
    feedback: null,
  })

  const sync = () => void (view.state = { ...game.publicState(), locked: password.value !== '' })
  const answer = () => {
    const { rounds, roundIndex } = game.snapshot()
    return rounds[roundIndex].song.answers[0]
  }
  const submit = (text: string) => {
    const result = game.submit(myId, text)
    if (result === 'ignored') return
    view.feedback = { correct: result === 'correct', seq: (view.feedback?.seq ?? 0) + 1 }
    if (isSolo && result === 'correct') game.reveal()
    sync()
  }
  const setSongs = (list: Song[], source: string) => {
    songs.value = list
    songSource.value = source
    game.setSongs(list.map((song) => ({ ...song, url: silence })))
    sync()
  }

  setSongs(DEV_SONGS, 'made-up songs')
  if (phase !== 'lobby') playSomeRounds()
  if (phase === 'results') game.end()
  if (phase === 'game') setStage()
  if (ids.length > 4) game.disconnect(ids[4])
  sync()

  function play(): void {
    game.play()
    game.startTimer()
  }

  function playSomeRounds(): void {
    game.start()
    for (let round = 0; round < 3; round++) {
      play()
      ids.forEach((id, i) => {
        now += 1300
        if ((i + round) % 3) game.submit(id, answer())
      })
      game.reveal()
      game.next()
    }
  }

  function setStage(): void {
    if (stage === 'Not played yet' && !isSolo) return // solo songs start by themselves
    if (stage === 'Waiting for the song') return game.play()
    play()
    now += 4200
    ids.filter((id) => id !== myId).forEach((id, i) => i < 2 && game.submit(id, i === 0 ? answer() : 'no idea'))
    now += 7800
    if (stage === 'Timer paused') {
      const { id } = game.publicState().playback!
      game.songStarted(myId, id)
      game.songLoading(myId, id, true)
    }
    if (stage === 'Wrong answer') game.submit(myId, 'no idea')
    if (stage === 'Found' || stage === 'Revealed') game.submit(myId, answer())
    if (stage === 'Gave up') game.giveUp(myId)
    if (stage === "Time's up") now += 60000
    if (stage === 'Revealed' || (isSolo && ['Found', 'Gave up', "Time's up"].includes(stage))) game.reveal()
  }

  function act<A extends unknown[]>(action: (...args: A) => unknown): (...args: A) => void {
    return (...args) => {
      action(...args)
      sync()
    }
  }

  const giveUp = act(() => game.giveUp(myId))
  const player: Pick<ClientSession, keyof ClientSession> = { role: 'player', view, submit, giveUp, songStarted: () => {}, songLoading: () => {}, leave: () => {} }
  const solo: Pick<SoloSession, keyof SoloSession> = {
    role: 'solo',
    view,
    game,
    songs,
    songSource,
    submit,
    songStarted: () => {},
    songLoading: () => {},
    leave: () => {},
    sync,
    setSongs,
    updateSettings: act((patch) => game.updateSettings(patch)),
    start: act(() => game.start() && isSolo && play()),
    play: act(play),
    reveal: act(() => game.reveal()),
    next: act(() => {
      game.next()
      if (isSolo) play()
    }),
    endGame: act(() => game.end()),
    backToLobby: act(() => game.backToLobby()),
  }
  const host: Pick<HostSession, keyof HostSession> = {
    ...solo,
    role: 'host',
    password,
    passwordHash: shallowRef(null),
    connectedPlayers: 0,
    giveUp,
    suspend: () => {},
    setPassword: act((value: string) => (password.value = value.trim())),
  }
  return { solo, host, player }[role] as Session
}
