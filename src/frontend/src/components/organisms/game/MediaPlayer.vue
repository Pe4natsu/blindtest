<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useAdSkip } from '../../../composables/useAdSkip'
import { AdDetector } from '../../../lib/videos/adDetector'
import { clampStart, youtubeId } from '../../../lib/videos/media'
import type { Playback } from '../../../lib/session/protocol'
import { SongDetector } from '../../../lib/videos/songDetector'
import { YT_BUFFERING, YT_PLAYING, describeYouTubeError, loadYouTubeApi, type YTPlayer } from '../../../lib/videos/youtube'
import AdPrompt from '../../atoms/game/AdPrompt.vue'
import AppIcon from '../../atoms/common/AppIcon.vue'
import BaseButton from '../../atoms/common/BaseButton.vue'

const props = defineProps<{
  playback: Playback | null
  /** Hides the picture (but not the sound) while players are guessing. Ads are shown, so that they can be skipped. */
  covered: boolean
}>()
const emit = defineEmits<{ started: [playbackId: number]; loading: [playbackId: number, isLoading: boolean] }>()

const videoEl = ref<HTMLVideoElement>()
const ytHost = ref<HTMLDivElement>()
const kind = ref<'file' | 'youtube'>('file')
const blocked = ref(false)
const isPlaying = ref(false)
/** The song stopped because the connection is too slow. */
const isBuffering = ref(false)
const isAd = ref(false)
const { isSkipping } = useAdSkip(ytHost, isAd)
/** The song itself has started: any ad before it is over. Also set when the song can't be played. */
const hasStarted = ref(false)
const error = ref<string | null>(null)
const isLoading = computed(
  () => !!props.playback && !props.playback.reveal && !blocked.value && !error.value && (!hasStarted.value || isBuffering.value),
)
const volume = ref(Number(localStorage.getItem('blindtest.volume') ?? 80))

/** Each playback gets a token so callbacks of an older one are ignored. */
let token = 0
let endTimer: ReturnType<typeof setInterval> | undefined
let blockedTimer: ReturnType<typeof setTimeout> | undefined
let detectTimer: ReturnType<typeof setInterval> | undefined
let yt: YTPlayer | null = null
let ytReady: Promise<YTPlayer> | null = null

/** Error 5 ("HTML5 player error") is often transient: rebuild the player and try again. */
const YT_MAX_RETRIES = 2
/** An ad starts at 0: a song starting later can be told from it (see SongDetector). */
const YT_MIN_START_S = 1
/** Short: at the end of an ad, the song's picture must be hidden at once. */
const DETECT_INTERVAL_MS = 50
const END_INTERVAL_MS = 100
/** Shorter stops are not worth pausing everyone's timer. */
const MIN_LOADING_MS = 300

interface YouTubePlayback {
  token: number
  videoId: string
  playback: Playback
  /** The song has played, so autoplay is not blocked. */
  started: boolean
  songDetector: SongDetector
  adDetector: AdDetector
  retries: number
}
let ytPending: YouTubePlayback | null = null
/** Video whose song has played in the current player: any ad before it is over. */
let ytPlayedId: string | null = null

function stopAll(): void {
  clearInterval(endTimer)
  clearTimeout(blockedTimer)
  clearInterval(detectTimer)
  videoEl.value?.pause()
  yt?.pauseVideo()
  ytPending = null
  blocked.value = false
  isPlaying.value = false
  isBuffering.value = false
  isAd.value = false
}

function markStarted(): void {
  clearInterval(detectTimer)
  isAd.value = false
  if (hasStarted.value || !props.playback) return
  hasStarted.value = true
  if (!props.playback.reveal) emit('started', props.playback.id)
}

/** Stops the snippet at a position of the song. A plain timer would cut it short whenever it stops to load. */
function stopAt(end: number, position: () => number): void {
  clearInterval(endTimer)
  endTimer = setInterval(() => {
    if (position() < end) return
    clearInterval(endTimer)
    videoEl.value?.pause()
    yt?.pauseVideo()
  }, END_INTERVAL_MS)
}

function start(playback: Playback | null): void {
  const t = ++token
  stopAll()
  error.value = null
  hasStarted.value = false
  if (!playback) return
  const id = youtubeId(playback.url)
  kind.value = id ? 'youtube' : 'file'
  if (id) void playYouTube(id, playback, t)
  else playFile(playback, t)
}

function playFile(playback: Playback, t: number): void {
  const video = videoEl.value
  if (!video) return
  video.volume = volume.value / 100
  const begin = () => {
    if (t !== token) return
    const from = clampStart(playback.start, video.duration, playback.seconds)
    video.currentTime = from
    stopAt(from + playback.seconds, () => video.currentTime)
    video.play().catch((err: DOMException) => {
      if (t !== token) return
      if (err.name === 'NotAllowedError') blocked.value = true
      else if (err.name !== 'AbortError') error.value = 'Could not play this song.'
    })
  }
  if (video.dataset.url !== playback.url) {
    video.dataset.url = playback.url
    video.src = playback.url
    video.addEventListener('loadedmetadata', begin, { once: true })
  } else if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
    begin()
  } else {
    video.addEventListener('loadedmetadata', begin, { once: true })
  }
}

function onVideoPlaying(): void {
  isPlaying.value = true
  isBuffering.value = false
  markStarted()
}

function onVideoPause(): void {
  isPlaying.value = false
  isBuffering.value = false
}

function onVideoError(): void {
  if (props.playback && kind.value === 'file') error.value = 'Could not load this song. Check its link.'
}

function ensureYouTube(): Promise<YTPlayer> {
  ytReady ??= loadYouTubeApi().then(
    (YT) =>
      new Promise<YTPlayer>((resolve) => {
        // The API replaces the element with an iframe, so give it one Vue does not manage.
        const el = document.createElement('div')
        ytHost.value!.appendChild(el)
        new YT.Player(el, {
          width: '100%',
          height: '100%',
          playerVars: { controls: 0, disablekb: 1, playsinline: 1, rel: 0, fs: 0, iv_load_policy: 3 },
          events: {
            onReady: (e) => {
              yt = e.target
              yt.setVolume(volume.value)
              resolve(e.target)
            },
            onStateChange: (e) => onYouTubeState(e.data),
            onError: (e) => onYouTubeError(e.data),
          },
        })
      }),
  )
  ytReady.catch(() => (ytReady = null))
  return ytReady
}

async function playYouTube(videoId: string, playback: Playback, t: number, retries = 0): Promise<void> {
  let player: YTPlayer
  try {
    await nextTick()
    player = await ensureYouTube()
  } catch (err) {
    if (t === token) error.value = (err as Error).message
    return
  }
  if (t !== token) return
  const start = Math.max(YT_MIN_START_S, playback.start)
  ytPending = {
    token: t,
    videoId,
    playback,
    started: false,
    songDetector: new SongDetector(start, playback.seconds),
    adDetector: new AdDetector(),
    retries,
  }
  player.setVolume(volume.value)
  if (videoId === ytPlayedId) {
    // Loading the video again, for a replay or the reveal, could bring another ad.
    player.seekTo(start, true)
    player.playVideo()
  } else {
    ytPlayedId = null
    loadSnippet(player, videoId, start, playback.seconds)
  }
  clearInterval(detectTimer)
  detectTimer = setInterval(detect, DETECT_INTERVAL_MS)
  // If nothing plays after a few seconds, the browser most likely blocked autoplay.
  clearTimeout(blockedTimer)
  blockedTimer = setTimeout(() => {
    if (ytPending?.token === t && !ytPending.started && !isAd.value && !error.value) blocked.value = true
  }, 4000)
}

/**
 * YouTube stops the video itself at `endSeconds`, counted in the song's own time. A timer would
 * be wrong whenever an ad plays first: the ad would eat the snippet and the song would not stop.
 * (A start past the end of the video makes YouTube play it from the beginning. It can't be
 * corrected here: while an ad plays, getDuration() and getCurrentTime() describe the ad.)
 */
function loadSnippet(player: YTPlayer, videoId: string, start: number, seconds: number): void {
  player.loadVideoById({ videoId, startSeconds: start, endSeconds: start + seconds })
}

function onYouTubeState(state: number): void {
  const pending = ytPending
  if (!pending || pending.token !== token || !yt) return
  isPlaying.value = state === YT_PLAYING
  isBuffering.value = state === YT_BUFFERING
  if (state === YT_PLAYING && !pending.started) {
    pending.started = true
    blocked.value = false
    clearTimeout(blockedTimer)
  }
  detect()
}

function detect(): void {
  if (!yt || !ytPending || hasStarted.value) return
  const position = yt.getCurrentTime()
  isAd.value = ytPending.adDetector.isAd(yt.getPlayerState(), position, Date.now())
  if (isAd.value) blocked.value = false
  if (!isPlaying.value || !ytPending.songDetector.isSong(position, yt.getDuration(), Date.now())) return
  // seekTo() cancels the endSeconds of loadSnippet().
  const { playback } = ytPending
  if (ytPlayedId) stopAt(Math.max(YT_MIN_START_S, playback.start) + playback.seconds, () => yt?.getCurrentTime() ?? 0)
  ytPlayedId = ytPending.videoId
  markStarted()
}

function onYouTubeError(code: number): void {
  const pending = ytPending
  if (!pending || pending.token !== token) return
  clearTimeout(blockedTimer)
  blocked.value = false
  isPlaying.value = false
  ytPlayedId = null
  if (code === 5 && pending.retries < YT_MAX_RETRIES) {
    // Throw the player away (it can stay broken) and load the song again in a fresh one.
    yt?.destroy()
    yt = null
    ytReady = null
    ytHost.value?.replaceChildren()
    setTimeout(() => {
      if (pending.token === token) void playYouTube(pending.videoId, pending.playback, pending.token, pending.retries + 1)
    }, 500)
    return
  }
  error.value = describeYouTubeError(code)
}

function resume(): void {
  if (!props.playback) return
  blocked.value = false
  if (kind.value === 'youtube') yt?.playVideo()
  else videoEl.value?.play().catch(() => (blocked.value = true))
}

watch(
  () => props.playback?.id,
  () => start(props.playback),
)
watch(
  [isLoading, () => props.playback?.id],
  ([value, id], _, onCleanup) => {
    if (!value || id === undefined) return
    let isReported = false
    const timer = setTimeout(() => {
      isReported = true
      emit('loading', id, true)
    }, MIN_LOADING_MS)
    onCleanup(() => {
      clearTimeout(timer)
      if (isReported) emit('loading', id, false)
    })
  },
  { immediate: true },
)
// Nobody should wait for a song that can't be played.
watch(error, (value) => value && markStarted())
watch(volume, (v) => {
  localStorage.setItem('blindtest.volume', String(v))
  if (videoEl.value) videoEl.value.volume = v / 100
  yt?.setVolume(v)
})
onMounted(() => start(props.playback))
onBeforeUnmount(() => {
  token++
  stopAll()
  yt?.destroy()
})
</script>

<template>
  <div class="stage">
    <div class="screen">
      <video
        v-show="kind === 'file'"
        ref="videoEl"
        playsinline
        preload="auto"
        @playing="onVideoPlaying"
        @waiting="isBuffering = true"
        @pause="onVideoPause"
        @error="onVideoError"
      />
      <div v-show="kind === 'youtube'" ref="ytHost" class="yt-host" :class="{ skippable: isAd }" />
      <div v-if="covered && (!isAd || isSkipping)" class="cover"><slot name="cover" :is-playing="isPlaying && hasStarted && !isBuffering" :has-started="hasStarted" :is-loading="isLoading" /></div>
      <div v-if="blocked" class="blocked">
        <BaseButton tone="pink" size="large" @click="resume"><AppIcon name="play" />Tap to play</BaseButton>
      </div>
    </div>
    <p v-if="error" class="media-error error" role="alert">{{ error }}</p>
    <div class="controls">
      <AdPrompt v-if="isAd" />
      <label class="volume">
        <AppIcon name="volume" />
        <input v-model.number="volume" type="range" min="0" max="100" aria-label="Volume" />
      </label>
    </div>
  </div>
</template>

<style scoped>
.screen {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: var(--ink);
  border: var(--outline);
  overflow: hidden;
}
video,
.yt-host,
.yt-host :deep(iframe) {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  pointer-events: none;
}
.skippable,
.skippable :deep(iframe) {
  pointer-events: auto;
}
.cover,
.blocked {
  position: absolute;
  inset: 0;
  display: flex;
}
.blocked {
  align-items: center;
  justify-content: center;
}
.cover {
  pointer-events: none; /* a press on Skip must reach YouTube even when the cover is already back */
  background: var(--navy);
  color: var(--cream);
}
.media-error {
  margin-top: 8px;
}
.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  column-gap: 12px;
}
.volume {
  min-height: 44px;
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--navy);
}
.volume input {
  width: 140px;
  height: 44px;
  accent-color: var(--navy);
}

/* Phone held sideways, or its keyboard open: keep room for the answer box. */
@media (max-height: 500px) {
  .screen {
    aspect-ratio: auto;
    height: max(130px, 45dvh);
  }
}
</style>
