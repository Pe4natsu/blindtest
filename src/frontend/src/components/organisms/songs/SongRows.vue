<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { PAGE_SIZES, usePagination } from '../../../composables/usePagination'
import { draftProblem, isBlank, type SongDraft } from '../../../lib/songs/songDraft'
import PageNav from '../../molecules/common/PageNav.vue'
import SongRow from '../../molecules/songs/SongRow.vue'
import TextField from '../../molecules/common/TextField.vue'

/** The songs being edited, one page at a time. */
const props = defineProps<{ drafts: SongDraft[]; showProblems: boolean }>()
const emit = defineEmits<{ remove: [draft: SongDraft] }>()

const search = ref('')
const list = useTemplateRef<HTMLElement>('list')

const rows = computed(() => {
  const words = search.value.trim().toLowerCase()
  return props.drafts
    .map((draft, index) => ({ draft, number: index + 1 }))
    .filter(({ draft }) => !words || isBlank(draft) || `${draft.answers}\n${draft.url}`.toLowerCase().includes(words))
})
const { page, size, pageCount, pageItems, showIndex } = usePagination(() => rows.value)
watch(search, () => (page.value = 1), { flush: 'sync' })

function problemOf(draft: SongDraft): string | null {
  return props.showProblems && !isBlank(draft) ? draftProblem(draft) : null
}

/** From the bottom of a page, the next one must start at its top. */
async function handlePageTurn(): Promise<void> {
  await nextTick()
  list.value?.scrollIntoView()
}

/** Back to the first page of the whole list. */
function reset(): void {
  search.value = ''
  page.value = 1
}

/** Turns to the page of a song and puts the cursor in it. */
async function show(draft: SongDraft): Promise<void> {
  search.value = ''
  showIndex(props.drafts.findIndex((d) => d.id === draft.id))
  await nextTick()
  const row = document.getElementById(`song-${draft.id}`)
  row?.scrollIntoView({ block: 'center' })
  row?.querySelector('input')?.focus({ preventScroll: true })
}

defineExpose({ reset, show })
</script>

<template>
  <TextField v-if="drafts.length > 5" v-model="search" label="Find a song" type="search" placeholder="Title or link" />
  <template v-if="rows.length">
    <PageNav
      v-if="rows.length > PAGE_SIZES[0]"
      v-model:page="page"
      v-model:size="size"
      :page-count="pageCount"
      label="Pages, above the songs"
    />
    <ol ref="list" class="songs">
      <SongRow
        v-for="{ draft, number } in pageItems"
        :id="`song-${draft.id}`"
        :key="draft.id"
        v-model:url="draft.url"
        v-model:answers="draft.answers"
        v-model:start="draft.start"
        :number="number"
        :problem="problemOf(draft)"
        @remove="emit('remove', draft)"
      />
    </ol>
    <PageNav
      v-if="rows.length > PAGE_SIZES[0]"
      v-model:page="page"
      v-model:size="size"
      :page-count="pageCount"
      label="Pages, below the songs"
      @update:page="handlePageTurn"
    />
  </template>
  <p v-else>{{ search ? 'No song matches.' : 'This list is empty.' }}</p>
</template>

<style scoped>
.songs {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
  scroll-margin-top: 20px;
}
</style>
