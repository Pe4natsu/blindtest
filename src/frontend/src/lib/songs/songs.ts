import { normalizeAnswer } from '../game/match'

export interface Song {
  /** YouTube link or direct link to an audio/video file. */
  url: string
  /** Accepted answers; the first one is the display name. */
  answers: string[]
  /** Optional fixed start time in seconds (otherwise a random one is used). */
  start?: number
}

export class SongListError extends Error {}

/** Shorthand keys hold several accepted answers separated by "_", e.g. "Attack on Titan_Shingeki no Kyojin". */
export function splitAnswers(key: string): string[] {
  return key
    .split('_')
    .map((a) => a.trim())
    .filter(Boolean)
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Accepts either
 *   { "songs": [ { "url": "...", "answers": ["..."], "start": 30 } ] }
 * or the shorthand dict
 *   { "Naruto": "https://...", "Attack on Titan_Shingeki no Kyojin": ["https://...", "https://..."] }
 */
export function parseSongList(data: unknown): Song[] {
  if (!isObject(data)) throw new SongListError('Expected a JSON object.')
  if (Array.isArray(data.songs)) return data.songs.map(parseEntry)

  const songs: Song[] = []
  for (const [key, value] of Object.entries(data)) {
    const answers = splitAnswers(key)
    if (answers.length === 0) throw new SongListError(`Empty title "${key}".`)
    const urls = typeof value === 'string' ? [value] : value
    if (!Array.isArray(urls) || urls.length === 0 || !urls.every((u) => typeof u === 'string' && u.trim())) {
      throw new SongListError(`"${key}": expected a URL or a list of URLs.`)
    }
    for (const url of urls as string[]) songs.push({ url: url.trim(), answers })
  }
  return songs
}

function parseEntry(entry: unknown, index: number): Song {
  const where = `songs[${index}]`
  if (!isObject(entry)) throw new SongListError(`${where}: expected an object.`)
  // "src" and "answer" are the field names of the old Flask songs.json.
  const url = entry.url ?? entry.src
  let answers = entry.answers ?? entry.answer
  const start = entry.start
  if (typeof url !== 'string' || !url.trim()) throw new SongListError(`${where}: missing "url".`)
  if (typeof answers === 'string') answers = [answers]
  if (
    !Array.isArray(answers) ||
    answers.length === 0 ||
    !answers.every((a) => typeof a === 'string' && a.trim())
  ) {
    throw new SongListError(`${where}: "answers" must be a non-empty list of strings.`)
  }
  if (start !== undefined && start !== null && (typeof start !== 'number' || !(start >= 0))) {
    throw new SongListError(`${where}: "start" must be a number of seconds >= 0.`)
  }
  const song: Song = { url: url.trim(), answers: (answers as string[]).map((a) => a.trim()) }
  if (typeof start === 'number') song.start = start
  return song
}

export function titleKey(song: Song): string {
  return normalizeAnswer(song.answers[0])
}

export function countTitles(songs: Song[]): number {
  return new Set(songs.map(titleKey)).size
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = items.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Random selection of `count` songs, optionally keeping a single song per title. */
export function pickSongs(
  songs: readonly Song[],
  count: number,
  onePerTitle: boolean,
  random: () => number = Math.random,
): Song[] {
  let pool = shuffle(songs, random)
  if (onePerTitle) {
    const seen = new Set<string>()
    pool = pool.filter((song) => {
      const key = titleKey(song)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }
  return pool.slice(0, Math.max(0, count))
}

export async function loadSongListFromUrl(url: string): Promise<Song[]> {
  const response = await fetch(url, { cache: 'no-cache' })
  if (!response.ok) throw new SongListError(`Could not load ${url} (HTTP ${response.status}).`)
  let data: unknown
  try {
    data = await response.json()
  } catch {
    throw new SongListError(`${url} is not valid JSON.`)
  }
  return parseSongList(data)
}

export async function loadSongListFromFile(file: File): Promise<Song[]> {
  let data: unknown
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new SongListError(`${file.name} is not valid JSON.`)
  }
  return parseSongList(data)
}
