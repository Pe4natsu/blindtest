import type { StoredSongList } from './songStore'
import type { Song } from './songs'

/** A song being edited: plain text fields, which may be incomplete. */
export interface SongDraft {
  id: number
  url: string
  /** One accepted answer per line; the first one is the display name. */
  answers: string
  /** Seconds, or '' for a random start. */
  start: string
}

let nextId = 1

export function newDraft(song?: Song): SongDraft {
  return {
    id: nextId++,
    url: song?.url ?? '',
    answers: song?.answers.join('\n') ?? '',
    start: song?.start?.toString() ?? '',
  }
}

function answerLines(draft: SongDraft): string[] {
  return draft.answers
    .split('\n')
    .map((a) => a.trim())
    .filter(Boolean)
}

export function isWebLink(url: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(url.trim()).protocol)
  } catch {
    return false
  }
}

export function isBlank(draft: SongDraft): boolean {
  return !draft.url.trim() && !draft.answers.trim() && !draft.start.trim()
}

/** What must be fixed before the song can be used, or null. */
export function draftProblem(draft: SongDraft): string | null {
  if (!draft.url.trim()) return 'Add a link.'
  if (!isWebLink(draft.url)) return 'The link must start with https:// or http://.'
  if (answerLines(draft).length === 0) return 'Add at least one accepted answer.'
  if (!/^\d*(\.\d+)?$/.test(draft.start.trim())) return 'The start must be a number of seconds.'
  return null
}

export function draftToSong(draft: SongDraft): Song {
  const song: Song = { url: draft.url.trim(), answers: answerLines(draft) }
  const start = draft.start.trim()
  if (start) song.start = Number(start)
  return song
}

/** File name to suggest when saving a list that came from `source` (a file name, a link…). */
export function fileNameFor(source: string): string {
  return source.replace(/^bundled /, '').match(/[^/\\]+\.json/i)?.[0] ?? 'songs.json'
}

/** Downloads the list in the format `parseSongList` reads. */
export function downloadSongList(list: StoredSongList, fileName: string): void {
  const blob = new Blob([JSON.stringify({ songs: list.songs }, null, 2) + '\n'], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
