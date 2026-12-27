<script setup lang="ts">
import { computed } from 'vue'
import { isWebLink } from '../../../lib/songs/songDraft'
import AppIcon from '../../atoms/common/AppIcon.vue'
import SongThumbnail from '../../atoms/songs/SongThumbnail.vue'
import TextAreaField from '../common/TextAreaField.vue'
import TextField from '../common/TextField.vue'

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
    <div class="media">
      <span class="number" aria-hidden="true">{{ String(number).padStart(2, '0') }}</span>
      <SongThumbnail :url="url" />
    </div>
    <div class="link">
      <TextField
        v-model="url"
        label="Link"
        placeholder="https://www.youtube.com/watch?v=…"
        inputmode="url"
        autocomplete="off"
        spellcheck="false"
        :aria-label="`Link of ${name}`"
      />
    </div>
    <div class="start">
      <TextField
        v-model="start"
        label="Start (s)"
        placeholder="Random"
        inputmode="decimal"
        autocomplete="off"
        :aria-label="`Start of ${name}, in seconds`"
      />
    </div>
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
      <a
        v-if="safeUrl"
        :href="safeUrl"
        target="_blank"
        rel="noopener noreferrer"
        title="Open the link"
        :aria-label="`Open ${name}`"
      >
        <AppIcon name="open" />
      </a>
      <button type="button" class="remove" title="Remove" :aria-label="`Remove ${name}`" @click="emit('remove')">
        <AppIcon name="trash" />
      </button>
    </div>
    <p v-if="problem" class="error">{{ problem }}</p>
  </li>
</template>

<style scoped>
.song {
  display: grid;
  grid-template-columns: 120px minmax(0, 1fr) 110px;
  gap: 12px;
  padding: 14px;
  scroll-margin: 20px;
  background: var(--cream);
  border: var(--outline);
}
.invalid {
  background: var(--red-soft);
}
.media {
  grid-row: 1 / 3;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.number {
  font-family: var(--font-mono);
  color: var(--navy);
}
.answers {
  grid-column: 2;
}
.actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
}
.actions > * {
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  font-size: 1.3rem;
  color: var(--navy);
  background: none;
  border: 0;
  cursor: pointer;
}
.actions .remove {
  color: var(--red);
}
.invalid .remove {
  color: #8f1d29; /* the red above is hard to see on the pink row */
}
.error {
  grid-column: 2 / -1;
  color: var(--ink);
}

@media (max-width: 640px) {
  .song {
    grid-template-columns: 110px minmax(0, 1fr) 44px;
  }
  .number {
    display: none;
  }
  .media {
    grid-row: 2;
    align-self: end;
  }
  .link,
  .error {
    grid-column: 1 / -1;
  }
  .start {
    grid-column: 2 / -1;
  }
  .answers {
    grid-column: 1 / 3;
  }
}
</style>
