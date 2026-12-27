<script setup lang="ts">
import { computed } from 'vue'
import { useCountdown } from '../../composables/useCountdown'
import type { Session } from '../../lib/session/session'
import DancingGirl from '../atoms/game/DancingGirl.vue'
import EqualizerBars from '../atoms/game/EqualizerBars.vue'
import LevelMeter from '../atoms/game/LevelMeter.vue'
import AnswerForm from '../molecules/game/AnswerForm.vue'
import HostDeck from '../molecules/game/HostDeck.vue'
import ObiCard from '../molecules/common/ObiCard.vue'
import SoloDeck from '../molecules/game/SoloDeck.vue'
import SoloScore from '../molecules/game/SoloScore.vue'
import MediaPlayer from '../organisms/game/MediaPlayer.vue'
import TrackList from '../organisms/game/TrackList.vue'

const props = defineProps<{ session: Session }>()

const view = computed(() => props.session.view)
const state = computed(() => props.session.view.state!)
const host = computed(() => (props.session.role === 'host' ? props.session : null))
const solo = computed(() => (props.session.role === 'solo' ? props.session : null))
const myStatus = computed(() => state.value.players.find((p) => p.id === view.value.myId)?.status)
const isFound = computed(() => myStatus.value === 'found')
const isRevealed = computed(() => state.value.phase === 'revealed')

const countdown = useCountdown(() => props.session.view)
// Giving up ends the time of that player only.
const remainingMs = computed(() => (myStatus.value === 'gaveUp' && !isRevealed.value ? 0 : countdown.value))
const secondsLeft = computed(() => (remainingMs.value === null ? null : Math.ceil(remainingMs.value / 1000)))
const level = computed(() => (remainingMs.value ?? 0) / (state.value.settings.guessSeconds * 1000))

const isWaitingForSong = computed(() => state.value.phase === 'round' && state.value.playback !== null && remainingMs.value === null)

const heading = computed(() => {
  if (isRevealed.value && solo.value) return isFound.value ? 'You found it!' : 'Not found'
  if (isRevealed.value) return 'Now playing'
  if (state.value.isTimerPaused) return 'Timer paused'
  return state.value.playback ? 'Now guessing' : 'Up next'
})
</script>

<template>
  <div class="layout">
    <ObiCard tone="navy" :word="solo ? 'SOLO MODE' : `ROOM ${view.roomCode}`">
      <template #band>
        <span class="label">Song</span>
        <span class="round">{{ String(state.round).padStart(2, '0') }}</span>
        <span class="total">/ {{ String(state.totalRounds).padStart(2, '0') }}</span>
      </template>

      <div class="heading">
        <h1 class="title big">{{ heading }}</h1>
        <div v-if="secondsLeft !== null" class="timer" role="timer" :aria-label="`${secondsLeft} seconds left`">
          <LevelMeter :level="level" :is-urgent="secondsLeft <= 5" />
          <span class="seconds">{{ secondsLeft }}s</span>
        </div>
        <p v-else-if="isWaitingForSong">{{ solo ? 'The timer starts with the song' : "The timer starts with everyone's song" }}</p>
      </div>

      <MediaPlayer :playback="state.playback" :covered="!isRevealed" @started="session.songStarted($event)" @loading="(id, isLoading) => session.songLoading(id, isLoading)">
        <template #cover="{ isPlaying, hasStarted, isLoading }">
          <div class="dancefloor"><DancingGirl class="girl" :is-playing="isPlaying" /></div>
          <div class="listen">
            <EqualizerBars :is-playing="isPlaying" />
            <p v-if="!state.playback">Waiting for the host to play the song…</p>
            <p v-else-if="!hasStarted" class="cue">Song coming up…</p>
            <p v-else-if="isLoading" class="cue">Loading…</p>
            <p v-else class="cue">{{ isPlaying ? 'Listen…' : 'Your guess?' }}</p>
          </div>
        </template>
      </MediaPlayer>

      <div v-if="state.revealedAnswers" class="answers" :class="solo && (isFound ? 'found' : 'missed')">
        <h2 class="title big song-title">{{ state.revealedAnswers[0] }}</h2>
        <p v-if="state.revealedAnswers.length > 1">Also accepted: {{ state.revealedAnswers.slice(1).join(' / ') }}</p>
      </div>

      <AnswerForm v-show="!isRevealed" :session="session" :remaining-ms="remainingMs" />
      <HostDeck v-if="host" :host="host" :state="state" />
      <SoloDeck v-if="solo" :session="solo" :state="state" />
    </ObiCard>

    <aside>
      <SoloScore v-if="solo" :state="state" />
      <TrackList v-else :players="state.players" :my-id="view.myId" show-scores :is-time-up="isRevealed || countdown === 0" />
    </aside>
  </div>
</template>

<style scoped>
.round {
  font-family: var(--font-display);
  font-size: 2.4rem;
  line-height: 1;
}
.total,
.seconds {
  font-family: var(--font-mono);
  white-space: nowrap;
}
.heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
}
.timer {
  display: flex;
  align-items: center;
  gap: 12px;
}
.seconds {
  min-width: 3ch;
  text-align: right;
  font-size: 1.6rem;
  font-weight: 500;
}
.dancefloor {
  flex: 0 0 46%;
  display: flex;
  background: var(--cream);
  border-right: var(--outline);
}
.girl {
  flex: 1;
  margin-top: 10px;
}
.listen {
  flex: 1;
  min-width: 0;
  align-items: flex-start;
  justify-content: center;
  padding: 16px clamp(14px, 6%, 40px);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.cue {
  font-family: var(--font-display);
  font-size: 1.4rem;
}
.answers {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.found,
.missed {
  padding: 12px 16px;
  border: var(--outline);
}
.found {
  background: var(--green);
}
.missed {
  background: var(--red-soft);
}

@media (max-width: 640px) {
  .round {
    font-size: 1.9rem;
  }
}
</style>
