<script setup lang="ts">
import { computed } from 'vue'
import { SETTING_LIMITS, type Settings } from '../../lib/protocol'
import type { HostSession } from '../../lib/session'
import { countTitles } from '../../lib/songs'

const props = defineProps<{ host: HostSession; settings: Settings }>()

const NUMERIC_SETTINGS: { key: keyof typeof SETTING_LIMITS; label: string }[] = [
  { key: 'rounds', label: 'Songs per game' },
  { key: 'snippetSeconds', label: 'Snippet length (s)' },
  { key: 'guessSeconds', label: 'Time to guess (s)' },
  { key: 'maxRandomStart', label: 'Random start up to (s)' },
  { key: 'maxTypos', label: 'Typos in long titles' },
]

const available = computed(() => {
  const songs = props.host.songs.value
  return props.settings.onePerTitle ? countTitles(songs) : songs.length
})
</script>

<template>
  <section class="divided">
    <h2 class="title">Liner notes</h2>
    <div class="settings">
      <label v-for="s in NUMERIC_SETTINGS" :key="s.key" class="cell">
        <span class="label">{{ s.label }}</span>
        <input
          type="number"
          :min="SETTING_LIMITS[s.key][0]"
          :max="SETTING_LIMITS[s.key][1]"
          :value="settings[s.key]"
          @change="host.updateSettings({ [s.key]: Number(($event.target as HTMLInputElement).value) })"
        />
      </label>
      <label class="cell check">
        <input
          type="checkbox"
          :checked="settings.onePerTitle"
          @change="host.updateSettings({ onePerTitle: ($event.target as HTMLInputElement).checked })"
        />
        <span>One song per title</span>
      </label>
    </div>
    <p v-if="available && settings.rounds > available" class="note">
      Only {{ available }} {{ available === 1 ? 'song' : 'songs' }} available: the game will stop there.
    </p>
  </section>
</template>

<style scoped>
.settings {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(170px, 45%), 1fr));
  gap: 12px;
}
.cell {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  padding: 10px 12px;
  background: white;
  border: var(--outline);
}
.cell:focus-within {
  outline: 3px solid var(--focus);
  outline-offset: 2px;
}
.label {
  letter-spacing: 0.04em;
}
input[type='number'] {
  width: 100%;
  padding: 0;
  font-family: var(--font-mono);
  font-size: 1.5rem;
  font-weight: 500;
  background: none;
  border: 0;
  outline: 0;
}
.check {
  flex-direction: row;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  font-weight: 700;
  cursor: pointer;
}
.check input {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  accent-color: var(--navy);
  outline: 0;
}
.note {
  font-size: 0.9rem;
}
</style>
