<script setup lang="ts">
import { computed } from 'vue'
import { isWebLink } from '../../lib/songDraft'
import TextAreaField from './TextAreaField.vue'
import TextField from './TextField.vue'

const props = defineProps<{ number: number; problem: string | null }>()
const emit = defineEmits<{ remove: [] }>()
const url = defineModel<string>('url', { required: true })
const answers = defineModel<string>('answers', { required: true })
const start = defineModel<string>('start', { required: true })

const safeUrl = computed(() => (isWebLink(url.value) ? url.value.trim() : null))
const name = computed(() => `song ${props.number}`)
</script>

<template>
  <li class="song" :class="{ invalid: problem }">
    <span class="number" aria-hidden="true">{{ String(number).padStart(2, '0') }}</span>
    <TextField
      v-model="url"
      label="Link"
      placeholder="https://www.youtube.com/watch?v=…"
      inputmode="url"
      autocomplete="off"
      spellcheck="false"
      :aria-label="`Link of ${name}`"
    />
    <TextField
      v-model="start"
      label="Start (s)"
      placeholder="Random"
      inputmode="decimal"
      autocomplete="off"
      :aria-label="`Start of ${name}, in seconds`"
    />
    <div class="answers">
      <TextAreaField
        v-model="answers"
        label="Accepted answers, one per line"
        placeholder="Attack on Titan&#10;Shingeki no Kyojin"
        spellcheck="false"
        :aria-label="`Accepted answers of ${name}, one per line`"
      />
    </div>
    <div class="actions">
      <a v-if="safeUrl" :href="safeUrl" target="_blank" rel="noopener noreferrer" :aria-label="`Open ${name}`">Open</a>
      <button type="button" :aria-label="`Remove ${name}`" @click="emit('remove')">Remove</button>
    </div>
    <p v-if="problem" class="error">{{ problem }}</p>
  </li>
</template>

<style scoped>
.song {
  display: grid;
  grid-template-columns: 2.4em minmax(0, 1fr) 110px;
  gap: 12px;
  padding: 14px;
  scroll-margin: 20px;
  background: var(--cream);
  border: var(--outline);
}
.invalid {
  background: var(--red-soft);
}
.number {
  padding-top: 32px;
  font-family: var(--font-mono);
  color: var(--navy);
}
.answers {
  grid-column: 2;
}
.actions {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}
.actions > * {
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  font-weight: 700;
  text-decoration: underline;
  color: var(--navy);
  background: none;
  border: 0;
  cursor: pointer;
}
.error {
  grid-column: 2 / -1;
  color: var(--ink);
}

@media (max-width: 640px) {
  .song {
    grid-template-columns: 110px minmax(0, 1fr);
  }
  .number {
    display: none;
  }
  .number + *,
  .answers,
  .error {
    grid-column: 1 / -1;
  }
  .answers {
    order: 1;
  }
  .error {
    order: 2;
  }
  .actions {
    flex-direction: row;
    justify-content: flex-end;
    align-items: flex-end;
    gap: 16px;
  }
}
</style>
