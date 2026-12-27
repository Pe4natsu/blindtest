import { youtubePlaylistId } from '../videos/media'
import type { Song } from './songs'
import { guessAnswer } from './videoTitle'
import { loadYouTubeApi, type YTPlayer } from '../videos/youtube'

/** YouTube's player never lists more videos than this. */
const MAX_VIDEOS = 200
const PLAYER_TIMEOUT_MS = 20_000
/** What oEmbed answers for videos that are removed, private or not embeddable: the game can't play them. */
const UNPLAYABLE = [400, 401, 403, 404]

export interface Playlist {
  title: string
  songs: Song[]
  /** Videos left out because the game can't play them. */
  skipped: number
  isTruncated: boolean
}

/** Title and channel of a public video or playlist. Unlike YouTube's Data API, it needs no key. */
function fetchOEmbed(url: string): Promise<Response> {
  return fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`)
}

/** Only YouTube's player lists a playlist without an API key, so a hidden one is used. */
async function listVideoIds(list: string): Promise<string[]> {
  const YT = await loadYouTubeApi()
  const host = document.createElement('div')
  host.hidden = true
  const el = document.createElement('div')
  host.appendChild(el)
  document.body.appendChild(host)
  let player: YTPlayer | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await new Promise<string[]>((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('YouTube did not list this playlist. Try again.')), PLAYER_TIMEOUT_MS)
      const check = ({ target }: { target: YTPlayer }) => {
        const ids = target.getPlaylist()
        if (ids?.length) resolve(ids)
      }
      player = new YT.Player(el, {
        events: {
          onReady: (e) => e.target.cuePlaylist({ listType: 'playlist', list }),
          onStateChange: check,
          onError: check, // the first video may be unplayable, which doesn't matter here
        },
      })
    })
  } finally {
    clearTimeout(timer)
    player?.destroy()
    host.remove()
  }
}

/** The song of a video, without answers if its title can't be read, or null if the game can't play it. */
async function videoToSong(id: string): Promise<Song | null> {
  const url = `https://www.youtube.com/watch?v=${id}`
  try {
    const response = await fetchOEmbed(url)
    if (UNPLAYABLE.includes(response.status)) return null
    if (!response.ok) return { url, answers: [] }
    const video = (await response.json()) as { title: string; author_name: string }
    return { url, answers: [guessAnswer(video.title, video.author_name)] }
  } catch {
    return { url, answers: [] }
  }
}

export async function loadPlaylist(url: string): Promise<Playlist> {
  const list = youtubePlaylistId(url)
  if (!list) throw new Error('This is not a link to a YouTube playlist.')

  const response = await fetchOEmbed(`https://www.youtube.com/playlist?list=${list}`).catch(() => null)
  if (!response) throw new Error('Could not reach YouTube.')
  if (UNPLAYABLE.includes(response.status)) {
    throw new Error('Playlist not found. It must be public or unlisted; mixes made by YouTube are not supported.')
  }
  if (!response.ok) throw new Error(`Could not read this playlist (HTTP ${response.status}).`)
  const { title } = (await response.json()) as { title: string }

  const ids = await listVideoIds(list)
  const videos = await Promise.all([...new Set(ids)].map(videoToSong))
  const songs = videos.filter((song) => song !== null)
  if (songs.length === 0) throw new Error('No video of this playlist can be played here.')
  return { title, songs, skipped: videos.length - songs.length, isTruncated: ids.length >= MAX_VIDEOS }
}
