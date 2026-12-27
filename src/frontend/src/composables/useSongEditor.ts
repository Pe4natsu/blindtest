import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { draftProblem, draftToSong, isBlank, newDraft, type SongDraft } from '../lib/songs/songDraft'
import type { StoredSongList } from '../lib/songs/songStore'

/** Holds the song list being edited, which only applies once `finish` accepts it. */
export function useSongEditor(initial: StoredSongList) {
  const drafts = ref<SongDraft[]>([])
  const source = ref('')
  const lastRemoved = ref<{ draft: SongDraft; index: number } | null>(null)
  const original = ref('')

  const current = computed(() => JSON.stringify(drafts.value.filter((d) => !isBlank(d)).map(draftToSong)))
  const isDirty = computed(() => current.value !== original.value)

  function open(list: StoredSongList): void {
    drafts.value = list.songs.map(newDraft)
    source.value = list.source
    lastRemoved.value = null
    original.value = current.value
  }

  function add(): SongDraft {
    const draft = newDraft()
    drafts.value.push(draft)
    return draft
  }

  function remove(draft: SongDraft): void {
    const index = drafts.value.findIndex((d) => d.id === draft.id)
    drafts.value.splice(index, 1)
    lastRemoved.value = isBlank(draft) ? null : { draft, index }
  }

  function undoRemove(): void {
    if (!lastRemoved.value) return
    const { draft, index } = lastRemoved.value
    drafts.value.splice(index, 0, draft)
    lastRemoved.value = null
  }

  /** The first song that can't be used as it is. Empty rows don't count. */
  const incomplete = computed(() => drafts.value.find((d) => !isBlank(d) && draftProblem(d)))

  /** The finished list. Call it only once there are no problems left. */
  function finish(name = source.value): StoredSongList {
    const isRenamed = name !== source.value
    drafts.value = drafts.value.filter((d) => !isBlank(d))
    if (isDirty.value && !isRenamed && !name.endsWith('(edited)')) name = `${name || 'new list'} (edited)`
    source.value = name
    lastRemoved.value = null
    original.value = current.value
    return { songs: drafts.value.map(draftToSong), source: name }
  }

  function onBeforeUnload(event: BeforeUnloadEvent): void {
    if (isDirty.value) event.preventDefault()
  }
  onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))
  onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))

  open(initial)
  return { drafts, source, isDirty, lastRemoved, open, add, remove, undoRemove, incomplete, finish }
}
