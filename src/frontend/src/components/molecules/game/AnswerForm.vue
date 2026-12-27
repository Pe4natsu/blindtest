<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import { MAX_ANSWER_LENGTH } from '../../../lib/session/protocol'
import type { Session } from '../../../lib/session/session'
import BaseButton from '../../atoms/common/BaseButton.vue'

const props = defineProps<{ session: Session; remainingMs: number | null }>()

const inputId = useId()
const input = useTemplateRef<HTMLInputElement>('input')
const answer = ref('')
const isShaking = ref(false)

const state = computed(() => props.session.view.state!)
const status = computed(() => state.value.players.find((p) => p.id === props.session.view.myId)?.status)
/** Alone, giving up reveals the song: that button is in the SoloDeck. */
const room = computed(() => (props.session.role === 'solo' ? null : props.session))
const isTimeUp = computed(() => props.remainingMs !== null && props.remainingMs <= 0)
const isReconnecting = computed(() => props.session.view.status === 'reconnecting')
const canAnswer = computed(
  () =>
    !isReconnecting.value &&
    state.value.phase === 'round' &&
    state.value.playback !== null &&
    !isTimeUp.value &&
    status.value !== 'found' &&
    status.value !== 'gaveUp',
)

const placeholder = computed(() => {
  if (state.value.phase === 'revealed') return 'Song revealed'
  if (status.value === 'found') return 'Well done!'
  if (status.value === 'gaveUp') return 'You gave up'
  if (isReconnecting.value) return 'Reconnecting…'
  if (!state.value.playback) return 'Get ready…'
  if (isTimeUp.value) return "Time's up!"
  return 'Type the title…'
})

const message = computed(() => {
  if (status.value === 'found') return 'You found it!'
  if (status.value === 'wrong' && canAnswer.value) return 'Not quite. Try again!'
  return ''
})

function handleSubmit(): void {
  if (!canAnswer.value || !answer.value.trim()) return
  props.session.submit(answer.value)
  answer.value = ''
}

watch(
  () => props.session.view.feedback?.seq,
  async () => {
    if (props.session.view.feedback?.correct !== false) return
    isShaking.value = false
    await nextTick()
    isShaking.value = true
  },
)
watch(
  () => state.value.round,
  () => (answer.value = ''),
)
watch(
  canAnswer,
  async (can) => {
    if (!can) return
    await nextTick()
    input.value?.focus()
  },
  { immediate: true },
)
</script>

<template>
  <form class="answer" @submit.prevent="handleSubmit">
    <label class="question" :for="inputId">What's the title of the anime/series/movie/game?</label>
    <div class="row" :class="{ 'can-give-up': room }">
      <input :id="inputId" ref="input" v-model="answer" class="input" :class="[status, { shake: isShaking }]"
        type="text" :placeholder="placeholder" :disabled="!canAnswer" :maxlength="MAX_ANSWER_LENGTH" autocomplete="off"
        enterkeyhint="send" />
      <BaseButton class="submit" type="submit" tone="pink" :disabled="!canAnswer || !answer.trim()">Submit</BaseButton>
      <BaseButton v-if="room" class="give-up" :disabled="!canAnswer" @click="room.giveUp()">Give up</BaseButton>
    </div>
    <p class="message" :class="status" role="status">{{ message }}</p>
  </form>
</template>

<style scoped>
.answer {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.question {
  font-weight: 700;
  color: var(--navy);
}

.input {
  flex: 1 1 140px;
  width: auto;
}

.input:disabled {
  background: var(--blush);
}

.input::placeholder {
  color: var(--muted);
  opacity: 1;
}

.input.found {
  background: var(--green);
}

.input.wrong {
  background: var(--red-soft);
}

.input.found::placeholder,
.input.wrong::placeholder {
  color: var(--ink);
}

.submit,
.give-up {
  min-height: 50px;
}

/* Phones: the two buttons share a line under the answer. */
@media (max-width: 480px) {
  .can-give-up .input {
    flex-basis: 100%;
  }

  .can-give-up .submit,
  .can-give-up .give-up {
    flex: 1;
  }
}

.message {
  min-height: 1.5em;
  font-weight: 700;
}

.message.found {
  color: #1b6e35;
}

.message.wrong {
  color: #b3261e;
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
</style>
