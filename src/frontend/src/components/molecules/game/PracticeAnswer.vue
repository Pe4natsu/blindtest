<script setup lang="ts">
import { ref } from 'vue'
import { isCorrect } from '../../../lib/game/match'
import { DEFAULT_SETTINGS, MAX_ANSWER_LENGTH } from '../../../lib/session/protocol'
import BaseButton from '../../atoms/common/BaseButton.vue'
import TextField from '../common/TextField.vue'

/** An answer box that follows the real rules, without a game. */
const props = defineProps<{ title: string; otherTitles: string[] }>()

const answer = ref('')
const result = ref<'found' | 'wrong' | null>(null)

function handleSubmit(): void {
  if (!answer.value.trim()) return
  result.value = isCorrect(answer.value, [props.title], DEFAULT_SETTINGS.maxTypos, props.otherTitles) ? 'found' : 'wrong'
}
</script>

<template>
  <form class="practice" @submit.prevent="handleSubmit">
    <TextField
      v-model="answer"
      :label="`Practice: this song is from ${title}`"
      placeholder="Try a typo…"
      :maxlength="MAX_ANSWER_LENGTH"
      autocomplete="off"
      @update:model-value="result = null"
    />
    <BaseButton type="submit" tone="pink" :disabled="!answer.trim()">Submit</BaseButton>
    <p class="message" :class="result" role="status">
      {{ result === 'found' ? 'You found it!' : result === 'wrong' ? 'Not quite. Try again!' : '' }}
    </p>
  </form>
</template>

<style scoped>
.practice {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 10px;
}
.message {
  grid-column: 1 / -1;
  min-height: 1.5em;
  font-weight: 700;
}
.found {
  color: #1b6e35;
}
.wrong {
  color: #b3261e;
}
</style>
