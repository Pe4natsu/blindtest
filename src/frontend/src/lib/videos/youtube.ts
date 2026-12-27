/** Minimal typing and loader for the YouTube IFrame Player API. */

export interface YTPlayer {
  loadVideoById(options: { videoId: string; startSeconds?: number; endSeconds?: number }): void
  cuePlaylist(options: { listType: 'playlist'; list: string }): void
  /** Video ids, once a playlist is cued. */
  getPlaylist(): string[] | null
  playVideo(): void
  pauseVideo(): void
  stopVideo(): void
  seekTo(seconds: number, allowSeekAhead: boolean): void
  setVolume(volume: number): void
  getDuration(): number
  getCurrentTime(): number
  getPlayerState(): number
  destroy(): void
}

export interface YTPlayerOptions {
  width?: string | number
  height?: string | number
  playerVars?: Record<string, string | number>
  events?: {
    onReady?: (event: { target: YTPlayer }) => void
    onStateChange?: (event: { data: number; target: YTPlayer }) => void
    onError?: (event: { data: number; target: YTPlayer }) => void
  }
}

interface YTNamespace {
  Player: new (element: HTMLElement, options: YTPlayerOptions) => YTPlayer
}

declare global {
  interface Window {
    YT?: YTNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

export const YT_UNSTARTED = -1
export const YT_PLAYING = 1
export const YT_BUFFERING = 3

let apiPromise: Promise<YTNamespace> | null = null

export function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  apiPromise ??= new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      resolve(window.YT!)
    }
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.onerror = () => {
      apiPromise = null
      reject(new Error('Could not load the YouTube player.'))
    }
    document.head.appendChild(script)
  })
  return apiPromise
}

export function describeYouTubeError(code: number): string {
  if (code === 101 || code === 150) return "This YouTube video doesn't allow being embedded in other sites."
  if (code === 100) return 'This YouTube video was removed or is private.'
  if (code === 2) return 'This YouTube link is not valid.'
  if (code === 5) {
    return "YouTube's player failed to play this video (error 5), even after retrying. Browser extensions such as ad blockers often cause this: try Replay, or allow this site and youtube.com in the extension."
  }
  return `YouTube could not play this video (error ${code}).`
}
