<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { MAX_ANSWER_LENGTH } from '../lib/protocol'
import type { Session } from '../lib/session'
import MediaPlayer from './MediaPlayer.vue'
import PlayerList from './PlayerList.vue'

const props = defineProps<{ session: Session }>()

const view = computed(() => props.session.view)
const state = computed(() => props.session.view.state!)
const host = computed(() => (props.session.role === 'host' ? props.session : null))
const me = computed(() => state.value.players.find((p) => p.id === view.value.myId))

// Countdown, computed locally from the time left when the last state arrived.
const now = ref(Date.now())
const ticker = setInterval(() => (now.value = Date.now()), 200)
onBeforeUnmount(() => clearInterval(ticker))

const remainingMs = computed(() => {
  const left = state.value.guessRemainingMs
  if (left === null) return null
  // `now` ticks every 200 ms and can be slightly older than the state: never count up.
  const elapsed = Math.max(0, now.value - view.value.stateReceivedAt)
  return Math.max(0, left - elapsed)
})
const secondsLeft = computed(() => (remainingMs.value === null ? null : Math.ceil(remainingMs.value / 1000)))
const isLastRound = computed(() => state.value.round >= state.value.totalRounds)

const canAnswer = computed(
  () =>
    state.value.phase === 'round' &&
    remainingMs.value !== null &&
    remainingMs.value > 0 &&
    me.value?.status !== 'found',
)

const placeholder = computed(() => {
  if (state.value.phase === 'revealed') return 'Song revealed'
  if (me.value?.status === 'found') return 'Well done!'
  if (remainingMs.value === null) return 'Wait for the song to play…'
  if (remainingMs.value <= 0) return "Time's up!"
  return 'Type the title here…'
})

const inputClass = computed(() => {
  if (state.value.phase !== 'round') return ''
  if (me.value?.status === 'found') return 'correct-answer'
  if (me.value?.status === 'wrong') return 'wrong-answer'
  return ''
})

const answer = ref('')
const answerInput = ref<HTMLInputElement>()
const shake = ref(false)

function submit(): void {
  if (!canAnswer.value || !answer.value.trim()) return
  props.session.submit(answer.value)
  answer.value = ''
}

watch(
  () => view.value.feedback?.seq,
  () => {
    if (view.value.feedback && !view.value.feedback.correct) {
      shake.value = false
      void nextTick(() => (shake.value = true))
    }
  },
)
watch(
  () => state.value.round,
  () => (answer.value = ''),
)
watch(canAnswer, async (can) => {
  if (!can) return
  await nextTick()
  answerInput.value?.focus()
})
</script>

<template>
  <section class="game">
    <template v-if="state.phase === 'ended'">
      <h1>Game over</h1>
      <PlayerList :players="state.players" :my-id="view.myId" ranked show-scores />
      <div v-if="host" class="row">
        <button class="host-button" @click="host.start()">Start a new game</button>
        <button class="button" @click="host.backToLobby()">Back to the lobby</button>
      </div>
      <p v-else class="waiting">Waiting for the host…</p>
    </template>

    <template v-else>
      <div class="topbar">
        <span class="pill">Song {{ state.round }} / {{ state.totalRounds }}</span>
        <span v-if="secondsLeft !== null" class="pill" :class="{ urgent: secondsLeft <= 5 }">⏱ {{ secondsLeft }} s</span>
      </div>

      <div class="song-card">
        <MediaPlayer :playback="state.playback" :covered="state.phase !== 'revealed'">
          <template #cover>
            <span v-if="!state.playback">Waiting for the host to play the song…</span>
            <span v-else class="listen">🎵<br />Guess the title!</span>
          </template>
        </MediaPlayer>
        <h2 v-if="state.revealedAnswers" class="song-title">{{ state.revealedAnswers.join(' / ') }}</h2>
      </div>

      <div class="panel">
        <div v-if="host" class="row">
          <template v-if="state.phase === 'round'">
            <button class="button" @click="host.play()">{{ state.playback ? 'Replay song' : 'Play song' }}</button>
            <button class="button" @click="host.reveal()">Reveal</button>
          </template>
          <button v-else class="button" @click="host.next()">{{ isLastRound ? 'Show results' : 'Next song' }}</button>
        </div>
        <form class="answer" @submit.prevent="submit">
          <input
            ref="answerInput"
            v-model="answer"
            class="text-input"
            :class="[inputClass, { shake }]"
            type="text"
            :placeholder="placeholder"
            :disabled="!canAnswer"
            :maxlength="MAX_ANSWER_LENGTH"
            autocomplete="off"
            enterkeyhint="send"
          />
          <button class="button" type="submit" :disabled="!canAnswer || !answer.trim()">Submit</button>
        </form>
      </div>

      <PlayerList :players="state.players" :my-id="view.myId" show-scores />
    </template>
  </section>
</template>

<style scoped>
.game {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}
h1 {
  color: white;
}
.topbar {
  display: flex;
  gap: 0.75rem;
}
.pill {
  background: #2a364b;
  color: white;
  border-radius: 25px;
  padding: 0.6rem 1rem;
  font-weight: bold;
}
.pill.urgent {
  background: #a33;
}
.song-card {
  width: min(640px, 100%);
  box-sizing: border-box;
  background: white;
  padding: 1rem;
  border-radius: 10px;
  text-align: center;
}
.song-card :deep(.volume) {
  color: #333;
}
.song-title {
  margin: 0.75rem 0 0;
}
.listen {
  font-size: 1.5rem;
}
.panel {
  width: min(640px, 100%);
  box-sizing: border-box;
  text-align: center;
  background: rgb(40, 50, 73);
  padding: 1.25rem;
  border-radius: 10px;
}
.row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
}
.answer {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
}
.answer .text-input {
  flex: 1;
  min-width: 200px;
  max-width: 360px;
}
.shake {
  animation: shake 0.35s;
}
@keyframes shake {
  25% {
    transform: translateX(-6px);
  }
  75% {
    transform: translateX(6px);
  }
}
.waiting {
  color: white;
}
</style>
