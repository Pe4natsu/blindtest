<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useSongEditor } from '../../composables/useSongEditor'
import { downloadSongList, draftProblem, fileNameFor, isBlank, type SongDraft } from '../../lib/songDraft'
import type { StoredSongList } from '../../lib/songStore'
import { loadSongListFromFile } from '../../lib/songs'
import BaseButton from '../atoms/BaseButton.vue'
import JsonFileButton from '../molecules/JsonFileButton.vue'
import ObiCard from '../molecules/ObiCard.vue'
import SaveBar from '../molecules/SaveBar.vue'
import SongRow from '../molecules/SongRow.vue'
import TextField from '../molecules/TextField.vue'

const props = defineProps<{ list: StoredSongList }>()
const emit = defineEmits<{ apply: [list: StoredSongList]; close: [] }>()

const { drafts, source, isDirty, lastRemoved, open, add, remove, undoRemove, incomplete, finish } = useSongEditor(
  props.list,
)
const search = ref('')
const message = ref('')
const error = ref<string | null>(null)
/** Problems are only pointed out once the user tries to save. */
const isChecked = ref(false)

const blocker = computed(() => {
  if (error.value) return error.value
  return isChecked.value && incomplete.value ? 'Some songs are incomplete. Fix or remove them first.' : null
})
const status = computed(() => (isDirty.value ? 'Unsaved changes.' : message.value))

const rows = computed(() => {
  const words = search.value.trim().toLowerCase()
  return drafts.value
    .map((draft, index) => ({ draft, number: index + 1 }))
    .filter(({ draft }) => !words || isBlank(draft) || `${draft.answers}\n${draft.url}`.toLowerCase().includes(words))
})

function problemOf(draft: SongDraft): string | null {
  return isChecked.value && !isBlank(draft) ? draftProblem(draft) : null
}

function reset(): void {
  search.value = ''
  message.value = ''
  error.value = null
  isChecked.value = false
}

function canDiscard(): boolean {
  return !isDirty.value || confirm('Discard your changes to the song list?')
}

async function focusSong(draft: SongDraft): Promise<void> {
  await nextTick()
  const row = document.getElementById(`song-${draft.id}`)
  row?.scrollIntoView({ block: 'center' })
  row?.querySelector('input')?.focus({ preventScroll: true })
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

function handleAdd(): void {
  search.value = ''
  void focusSong(add())
}

/** Hands the list over to the game, or points at what must be fixed first. */
function apply(name?: string): StoredSongList | null {
  message.value = ''
  error.value = null
  if (incomplete.value) {
    isChecked.value = true
    search.value = ''
    void focusSong(incomplete.value)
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
      <JsonFileButton @pick="handleFile">Open a .json file</JsonFileButton>
      <BaseButton size="small" @click="handleNew">New list</BaseButton>
    </div>
    <TextField v-if="drafts.length > 5" v-model="search" label="Find a song" type="search" placeholder="Title or link" />

    <ol v-if="rows.length" class="songs">
      <SongRow
        v-for="{ draft, number } in rows"
        :id="`song-${draft.id}`"
        :key="draft.id"
        v-model:url="draft.url"
        v-model:answers="draft.answers"
        v-model:start="draft.start"
        :number="number"
        :problem="problemOf(draft)"
        @remove="remove(draft)"
      />
    </ol>
    <p v-else>{{ search ? 'No song matches.' : 'This list is empty.' }}</p>
    <div class="row"><BaseButton tone="pink" @click="handleAdd">Add a song</BaseButton></div>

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
.songs {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
