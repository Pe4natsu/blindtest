<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { useSongEditor } from '../../composables/useSongEditor'
import { loadPlaylist, type Playlist } from '../../lib/songs/playlist'
import { downloadSongList, fileNameFor, isBlank } from '../../lib/songs/songDraft'
import type { StoredSongList } from '../../lib/songs/songStore'
import { loadSongListFromFile } from '../../lib/songs/songs'
import BaseButton from '../atoms/common/BaseButton.vue'
import JsonFileButton from '../molecules/songs/JsonFileButton.vue'
import ObiCard from '../molecules/common/ObiCard.vue'
import PlaylistForm from '../molecules/songs/PlaylistForm.vue'
import SaveBar from '../molecules/songs/SaveBar.vue'
import SongRows from '../organisms/songs/SongRows.vue'

const props = defineProps<{ list: StoredSongList }>()
const emit = defineEmits<{ apply: [list: StoredSongList]; close: [] }>()

const { drafts, source, isDirty, lastRemoved, open, add, remove, undoRemove, incomplete, finish } = useSongEditor(
  props.list,
)
const songRows = useTemplateRef<InstanceType<typeof SongRows>>('rows')
const message = ref('')
const error = ref<string | null>(null)
/** Problems are only pointed out once the user tries to save. */
const isChecked = ref(false)
const isPlaylistFormOpen = ref(false)
const isLoadingPlaylist = ref(false)

const blocker = computed(() => {
  if (error.value) return error.value
  return isChecked.value && incomplete.value ? 'Some songs are incomplete. Fix or remove them first.' : null
})
const status = computed(() => (isDirty.value ? 'Unsaved changes.' : message.value))

function reset(): void {
  songRows.value?.reset()
  message.value = ''
  error.value = null
  isChecked.value = false
}

function canDiscard(): boolean {
  return !isDirty.value || confirm('Discard your changes to the song list?')
}

function handleNew(): void {
  if (!canDiscard()) return
  reset()
  open({ songs: [], source: '' })
}

async function handleFile(file: File): Promise<void> {
  if (!canDiscard()) return
  reset()
  try {
    open({ songs: await loadSongListFromFile(file), source: file.name })
  } catch (err) {
    error.value = (err as Error).message
  }
}

async function handlePlaylist(url: string): Promise<void> {
  if (!canDiscard()) return
  reset()
  isLoadingPlaylist.value = true
  try {
    const playlist = await loadPlaylist(url)
    open({ songs: playlist.songs, source: playlist.title })
    message.value = describePlaylist(playlist)
    isPlaylistFormOpen.value = false
  } catch (err) {
    error.value = (err as Error).message
  } finally {
    isLoadingPlaylist.value = false
  }
}

function describePlaylist({ skipped, isTruncated }: Playlist): string {
  const parts = ['Answers are guessed from the video titles: check them.']
  if (skipped) parts.push(`Skipped ${skipped} removed, private or non-embeddable ${skipped === 1 ? 'video' : 'videos'}.`)
  if (isTruncated) parts.push('YouTube only lists the first 200 videos.')
  return parts.join(' ')
}

async function handleAdd(): Promise<void> {
  const draft = add()
  await nextTick()
  void songRows.value?.show(draft)
}

/** Hands the list over to the game, or points at what must be fixed first. */
function apply(name?: string): StoredSongList | null {
  message.value = ''
  error.value = null
  if (incomplete.value) {
    isChecked.value = true
    void songRows.value?.show(incomplete.value)
    return null
  }
  isChecked.value = false
  if (drafts.value.every(isBlank)) {
    error.value = 'Add at least one song first.'
    return null
  }
  const list = finish(name)
  emit('apply', list)
  return list
}

function handleSave(): void {
  const fileName = fileNameFor(source.value)
  const list = apply(fileName)
  if (!list) return
  downloadSongList(list, fileName)
  message.value = `Saved as ${fileName}. Your games now use this list.`
}

function handleUse(): void {
  if (apply()) emit('close')
}

function handleClose(): void {
  if (canDiscard()) emit('close')
}
</script>

<template>
  <ObiCard tone="navy" word="SONG LIST">
    <template #band><span class="label">Edit</span></template>
    <div class="heading">
      <h1 class="title big">Edit the song list</h1>
      <p class="summary">{{ drafts.length }} {{ drafts.length === 1 ? 'song' : 'songs' }} from {{ source || 'a new list' }}</p>
    </div>
    <div class="row">
      <JsonFileButton :disabled="isLoadingPlaylist" @pick="handleFile">Open a .json file</JsonFileButton>
      <BaseButton
        size="small"
        :disabled="isLoadingPlaylist"
        :aria-expanded="isPlaylistFormOpen"
        @click="isPlaylistFormOpen = !isPlaylistFormOpen"
      >
        List from playlist
      </BaseButton>
      <BaseButton size="small" :disabled="isLoadingPlaylist" @click="handleNew">New list</BaseButton>
    </div>
    <PlaylistForm v-if="isPlaylistFormOpen" :is-loading="isLoadingPlaylist" @submit="handlePlaylist" />
    <!-- The songs are about to be replaced: edits made meanwhile would be lost. -->
    <p v-if="isLoadingPlaylist" role="status">Reading the playlist…</p>
    <template v-else>
      <SongRows ref="rows" :drafts="drafts" :show-problems="isChecked" @remove="remove" />
      <div class="row"><BaseButton tone="pink" @click="handleAdd">Add a song</BaseButton></div>
    </template>

    <SaveBar
      :error="blocker"
      :removed="lastRemoved && (lastRemoved.draft.answers.split('\n')[0] || 'a song')"
      :status="status"
      @undo="undoRemove"
      @save="handleSave"
      @use="handleUse"
      @close="handleClose"
    />
  </ObiCard>
</template>

<style scoped>
.heading {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.summary {
  font-family: var(--font-mono);
  font-size: 0.85rem;
  overflow-wrap: anywhere;
}
</style>
