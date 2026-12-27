const YOUTUBE_ID = /^[\w-]{11}$/

/** Returns the video id of a YouTube link, or null for any other URL. */
export function youtubeId(url: string): string | null {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return null
  }
  const host = u.hostname.replace(/^(www\.|m\.|music\.)/, '')
  let id: string | null = null
  if (host === 'youtu.be') {
    id = u.pathname.slice(1).split('/')[0]
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (u.pathname === '/watch') id = u.searchParams.get('v')
    else id = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/]+)/)?.[1] ?? null
  }
  return id && YOUTUBE_ID.test(id) ? id : null
}

/** Returns the playlist id of a YouTube link (a playlist, or a video opened from one), or null. */
export function youtubePlaylistId(url: string): string | null {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return null
  }
  if (!/^((www|m|music)\.)?(youtube\.com|youtu\.be)$/.test(u.hostname)) return null
  const id = u.searchParams.get('list')
  return id && /^[\w-]+$/.test(id) ? id : null
}

/** Reads a start time from a link's `t` or `start` parameter ("90", "90s", "1m30s"). */
export function urlStartTime(url: string): number | undefined {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return undefined
  }
  const raw = u.searchParams.get('t') ?? u.searchParams.get('start')
  if (!raw) return undefined
  if (/^\d+(\.\d+)?$/.test(raw)) return Number(raw)
  const m = raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/)
  if (!m || !m[0]) return undefined
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0)
}

/** Keeps the snippet inside the media once its duration is known. */
export function clampStart(start: number, mediaDuration: number, snippetSeconds: number): number {
  if (!Number.isFinite(mediaDuration) || mediaDuration <= 0) return start
  return Math.max(0, Math.min(start, mediaDuration - snippetSeconds))
}
