<script setup lang="ts">
import { computed, ref } from 'vue'
import type { PlayerInfo } from '../../lib/session/protocol'
import AppIcon from '../atoms/common/AppIcon.vue'
import BackButton from '../atoms/common/BackButton.vue'
import BaseButton from '../atoms/common/BaseButton.vue'
import DancingGirl from '../atoms/game/DancingGirl.vue'
import EqualizerBars from '../atoms/game/EqualizerBars.vue'
import ObiCard from '../molecules/common/ObiCard.vue'
import PracticeAnswer from '../molecules/game/PracticeAnswer.vue'
import TrackList from '../organisms/game/TrackList.vue'

const emit = defineEmits<{ close: [] }>()

const TITLES = [
  'Listen to the song',
  'Type the title',
  'No idea? Give up',
  'Play alone or with friends',
  'Use your own songs',
]

const EXAMPLE_PLAYERS: PlayerInfo[] = [
  { id: 'hana', name: 'Hana', score: 8, foundCount: 3, status: 'found', foundAfterMs: 4200, points: 3, isHost: true, connected: true },
  { id: 'leo', name: 'Leo', score: 5, foundCount: 2, status: 'gaveUp', isHost: false, connected: true },
  { id: 'zoe', name: 'Zoe', score: 2, foundCount: 1, status: 'wrong', isHost: false, connected: true },
]

const step = ref(1)
const isLast = computed(() => step.value === TITLES.length)

function handleNext(): void {
  if (isLast.value) emit('close')
  else step.value++
}
</script>

<template>
  <ObiCard tone="pink" word="HOW TO PLAY">
    <template #band>
      <span class="label">Step</span>
      <span class="number">{{ step }}</span>
      <span class="total">/ {{ TITLES.length }}</span>
    </template>

    <div class="step">
      <h1 class="title big" aria-live="polite">{{ TITLES[step - 1] }}</h1>

      <template v-if="step === 1">
        <p>A short extract of a song plays on everyone's device. The video stays hidden: which anime, game, movie or series is it from?</p>
        <p>YouTube may show an ad first: press its Skip button when it appears. The timer waits for the song.</p>
        <div class="stage">
          <DancingGirl class="girl" is-playing />
          <div class="listen"><EqualizerBars is-playing /></div>
        </div>
      </template>

      <template v-else-if="step === 2">
        <p>The faster you are, the more you score: 3 points in the first third of the time, 2 in the second and 1 in the last. You can try as many times as you like.</p>
        <p>Capital letters and accents don't matter, and small typos are fine.</p>
        <PracticeAnswer title="Naruto" :other-titles="['Boruto']" />
      </template>

      <template v-else-if="step === 3">
        <p><strong>Give up</strong> ends your time for this song. The other players keep guessing.</p>
        <p>The answer can be revealed once everyone has found the song, given up or run out of time. The player list shows who has, and everyone's points:</p>
        <TrackList class="players" :players="EXAMPLE_PLAYERS" my-id="leo" show-scores is-time-up />
      </template>

      <ul v-else-if="step === 4" class="ways">
        <li>
          <AppIcon name="solo" class="icon" />
          <p><strong>Solo mode</strong> Each song starts by itself. The answer shows up when you find it, give up or run out of time.</p>
        </li>
        <li>
          <AppIcon name="note" class="icon" />
          <p>
            <strong>Host a game</strong> Create a room, send its code or link to your friends and choose the songs. For each song, click
            Play, then Reveal, then Next. Keep your tab open: your browser runs the game.
          </p>
        </li>
        <li>
          <AppIcon name="next" class="icon" />
          <p><strong>Join a game</strong> Open the link you were sent, or enter the room code.</p>
        </li>
      </ul>

      <template v-else>
        <p>The app comes with a list of songs. The <strong>Song editor</strong> lets you change it or make your own:</p>
        <ul class="ways">
          <li>
            <AppIcon name="edit" class="icon" />
            <p><strong>Add songs</strong> Paste a YouTube link, then write every answer you accept.</p>
          </li>
          <li>
            <AppIcon name="note" class="icon" />
            <p><strong>List from playlist</strong> Start from a YouTube playlist. Answers are guessed from the video titles, so check them.</p>
          </li>
          <li>
            <AppIcon name="down" class="icon" />
            <p><strong>Save as .json</strong> Keep your list in a file, to load it again or share it.</p>
          </li>
        </ul>
      </template>
    </div>

    <div class="divided">
      <div class="row">
        <BackButton v-if="step > 1" @click="step--">Previous</BackButton>
        <BaseButton class="next" tone="navy" @click="handleNext">{{ isLast ? 'Got it' : 'Next' }}</BaseButton>
      </div>
    </div>
  </ObiCard>
</template>

<style scoped>
.number {
  font-family: var(--font-display);
  font-size: 2.4rem;
  line-height: 1;
}
.total {
  font-family: var(--font-mono);
}
.step {
  min-height: 420px; /* the buttons stay in place from one step to the next */
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.step p {
  max-width: 68ch;
  line-height: 1.55;
}
.stage {
  flex: 1;
  min-height: 200px;
  display: flex;
  border: var(--outline);
}
.girl {
  flex: 0 0 46%;
  margin-top: 10px;
}
.listen {
  flex: 1;
  display: flex;
  align-items: center;
  padding: 16px clamp(14px, 6%, 40px);
  background: var(--navy);
  border-left: var(--outline);
}
.players {
  width: min(420px, 100%);
}
.ways {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.ways li {
  display: flex;
  gap: 16px;
}
.ways strong {
  display: block;
  color: var(--navy);
}
.icon {
  margin-top: 4px;
  font-size: 1.4rem;
  color: var(--navy);
}
.next {
  margin-left: auto;
}

@media (max-width: 640px) {
  .number {
    font-size: 1.9rem;
  }
  .step {
    min-height: 0;
  }
}
</style>
