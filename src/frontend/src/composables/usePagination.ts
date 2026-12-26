import { computed, ref, watch } from 'vue'

export const PAGE_SIZES = [10, 20, 50, 100]
const STORAGE_KEY = 'blindtest.songsPerPage'

/** Splits a list into pages. The page size is remembered by the browser. */
export function usePagination<T>(items: () => T[]) {
  const saved = Number(localStorage.getItem(STORAGE_KEY))
  const size = ref(PAGE_SIZES.includes(saved) ? saved : PAGE_SIZES[0])
  const requested = ref(1)

  const pageCount = computed(() => Math.max(1, Math.ceil(items().length / size.value)))
  /** Stays within the list when it gets shorter. */
  const page = computed({
    get: () => Math.min(requested.value, pageCount.value),
    set: (value) => (requested.value = value),
  })
  const pageItems = computed(() => items().slice((page.value - 1) * size.value, page.value * size.value))

  function showIndex(index: number): void {
    page.value = Math.floor(index / size.value) + 1
  }

  watch(size, (value, previous) => {
    localStorage.setItem(STORAGE_KEY, String(value))
    // Stay around the same songs.
    showIndex((requested.value - 1) * previous)
  })

  return { page, size, pageCount, pageItems, showIndex }
}
