import { computed, onBeforeUnmount, ref } from 'vue'
import type { SessionView } from '../lib/session/session'

/** Guessing time left, computed locally from the time left when the last state arrived. */
export function useCountdown(view: () => SessionView) {
  const now = ref(Date.now())
  const ticker = setInterval(() => (now.value = Date.now()), 200)
  onBeforeUnmount(() => clearInterval(ticker))

  return computed(() => {
    const left = view().state?.guessRemainingMs ?? null
    if (left === null || view().state?.isTimerPaused) return left
    // `now` ticks every 200 ms and can be slightly older than the state: never count up.
    const elapsed = Math.max(0, now.value - view().stateReceivedAt)
    return Math.max(0, left - elapsed)
  })
}
