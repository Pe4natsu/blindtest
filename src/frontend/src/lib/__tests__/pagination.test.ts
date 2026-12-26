import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import { usePagination } from '../../composables/usePagination'

describe('usePagination', () => {
  const storage = new Map<string, string>()

  beforeEach(() => {
    storage.clear()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('splits the list and stays inside it when it gets shorter', () => {
    const items = ref(Array.from({ length: 21 }, (_, i) => i))
    const { page, pageCount, pageItems, showIndex } = usePagination(() => items.value)
    expect(pageCount.value).toBe(3)
    expect(pageItems.value).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
    showIndex(20)
    expect(pageItems.value).toEqual([20])
    items.value.pop()
    expect(page.value).toBe(2)
    items.value = []
    expect([page.value, pageCount.value]).toEqual([1, 1])
  })

  it('stays around the same items when the size changes, and remembers it', async () => {
    const { page, size, pageItems } = usePagination(() => Array.from({ length: 200 }, (_, i) => i))
    page.value = 8 // items 70 to 79
    size.value = 50
    await nextTick()
    expect(page.value).toBe(2)
    expect(pageItems.value).toContain(70)
    expect(usePagination(() => []).size.value).toBe(50)
  })
})
