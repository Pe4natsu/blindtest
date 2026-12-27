import { onBeforeUnmount, onMounted, readonly, ref, watch, type Ref } from 'vue'

/** How long a press in the player is taken for a skip, unless the ad is over sooner. */
const SKIP_MS = 1500

/**
 * Follows the player's presses on YouTube's Skip button. That button is out of our reach, but a
 * press on it moves the focus into YouTube's frame. `isSkipping` lets the picture be hidden from
 * there on: YouTube reports the end of an ad only after the song's picture has shown up.
 */
export function useAdSkip(frameHost: Ref<HTMLElement | undefined>, isAd: Ref<boolean>) {
  const isSkipping = ref(false)
  let focusBefore: Element | null = null
  let timer: ReturnType<typeof setTimeout> | undefined

  function hasFocus(): boolean {
    return !!frameHost.value?.contains(document.activeElement)
  }

  /** Usually to the answer box. Also needed to notice the next press. */
  function giveFocusBack(): void {
    clearTimeout(timer)
    isSkipping.value = false
    if (!hasFocus()) return
    if (focusBefore instanceof HTMLElement && focusBefore !== document.body) focusBefore.focus({ preventScroll: true })
    else (document.activeElement as HTMLElement).blur()
  }

  function handleBlur(): void {
    if (!isAd.value || !hasFocus()) return
    isSkipping.value = true
    clearTimeout(timer)
    timer = setTimeout(giveFocusBack, SKIP_MS)
  }

  watch(isAd, (value) => {
    if (!value) giveFocusBack()
    else if (!hasFocus()) focusBefore = document.activeElement
  })
  onMounted(() => window.addEventListener('blur', handleBlur))
  onBeforeUnmount(() => {
    window.removeEventListener('blur', handleBlur)
    clearTimeout(timer)
  })
  return { isSkipping: readonly(isSkipping) }
}
