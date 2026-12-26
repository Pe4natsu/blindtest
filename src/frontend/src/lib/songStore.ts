import { loadSongListFromUrl, parseSongList, type Song } from './songs'

const STORAGE_KEY = 'blindtest.songList'

/** The list deployed with the site: put your own in src/frontend/public/songs.json. BASE_URL is absolute. */
export const BUNDLED_SONGS_URL = `${import.meta.env.BASE_URL}songs.json`

export interface StoredSongList {
  songs: Song[]
  source: string
}

/** Remembers the host's last list so a reload does not lose a list loaded from a file. */
export function saveSongList(list: StoredSongList): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    // Storage full or disabled: the list simply won't survive a reload.
  }
}

export function restoreSongList(): StoredSongList | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as { songs: unknown; source: unknown }
    const songs = parseSongList({ songs: data.songs })
    return songs.length ? { songs, source: String(data.source ?? 'saved list') } : null
  } catch {
    return null
  }
}

export async function loadBundledSongList(): Promise<StoredSongList | null> {
  try {
    return { songs: await loadSongListFromUrl(BUNDLED_SONGS_URL), source: 'bundled songs.json' }
  } catch {
    return null
  }
}
