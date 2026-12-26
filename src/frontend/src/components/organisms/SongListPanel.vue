<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LocalSession } from '../../lib/localSession'
import { loadBundledSongList, saveSongList } from '../../lib/songStore'
import { countTitles, loadSongListFromFile, loadSongListFromUrl, type Song } from '../../lib/songs'
import BaseButton from '../atoms/BaseButton.vue'
import JsonFileButton from '../molecules/JsonFileButton.vue'
import TextField from '../molecules/TextField.vue'

const props = defineProps<{ host: LocalSession }>()
const emit = defineEmits<{ edit: [] }>()

const songUrl = ref(localStorage.getItem('blindtest.songUrl') ?? '')
const error = ref<string | null>(null)
const isLoading = ref(false)

const songs = computed(() => props.host.songs.value)
const titleCount = computed(() => countTitles(songs.value))

async function useSongs(load: () => Promise<{ songs: Song[]; source: string } | null>): Promise<void> {
  error.value = null
  isLoading.value = true
  try {
    const list = await load()
    if (!list) throw new Error('No songs.json is bundled with this site.')
    if (list.songs.length === 0) throw new Error('This song list is empty.')
    props.host.setSongs(list.songs, list.source)
    saveSongList(list)
  } catch (err) {
    error.value = (err as Error).message
  } finally {
    isLoading.value = false
  }
}

function handleFile(file: File): void {
  void useSongs(async () => ({ songs: await loadSongListFromFile(file), source: file.name }))
}

function handleUrl(): void {
  const url = songUrl.value.trim()
  if (!url) return
  localStorage.setItem('blindtest.songUrl', url)
  void useSongs(async () => ({ songs: await loadSongListFromUrl(url), source: url }))
}
</script>

<template>
  <section class="divided">
    <h2 class="title">Disc contents</h2>
    <p v-if="songs.length" class="summary">
      <strong>{{ songs.length }} songs, {{ titleCount }} titles</strong> from {{ host.songSource.value }}
    </p>
    <p v-else class="summary">No song list loaded yet.</p>
    <div class="row">
      <BaseButton tone="navy" size="small" :disabled="isLoading" @click="useSongs(loadBundledSongList)">
        Use bundled list
      </BaseButton>
      <JsonFileButton :disabled="isLoading" @pick="handleFile">Load a JSON file</JsonFileButton>
      <BaseButton size="small" :disabled="isLoading" @click="emit('edit')">Edit the list</BaseButton>
    </div>
    <form class="url" @submit.prevent="handleUrl">
      <TextField v-model="songUrl" label="Or from a link" type="url" placeholder="https://…/songs.json" />
      <BaseButton type="submit" :disabled="isLoading || !songUrl.trim()">Load link</BaseButton>
    </form>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
.summary {
  font-family: var(--font-mono);
  font-size: 0.85rem;
  overflow-wrap: anywhere;
}
strong {
  font-weight: 500;
}
.url {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 10px;
}
</style>
