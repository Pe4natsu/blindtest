<script setup lang="ts">
import { computed } from 'vue'
import type { PublicState } from '../../../lib/session/protocol'
import type { LocalSession } from '../../../lib/session/localSession'
import AppIcon from '../../atoms/common/AppIcon.vue'
import BaseButton from '../../atoms/common/BaseButton.vue'

const props = defineProps<{ host: LocalSession; state: PublicState }>()

// The blue button is the one to click next.
const isRevealed = computed(() => props.state.phase === 'revealed')

function handleEnd(): void {
  if (confirm('End the game now? The songs left will not be played.')) props.host.endGame()
}
</script>

<template>
  <div class="divided">
    <span class="label">Host deck</span>
    <div class="row keys">
      <BaseButton :tone="isRevealed ? 'paper' : 'navy'" :disabled="state.phase !== 'round' || state.playback !== null" @click="host.play()">
        <AppIcon name="play" />Play
      </BaseButton>
      <BaseButton :disabled="state.phase !== 'round' || state.playback === null" @click="host.play()">
        <AppIcon name="replay" />Replay
      </BaseButton>
      <BaseButton :disabled="!state.isEveryoneDone" @click="host.reveal()">
        <AppIcon name="reveal" />Reveal
      </BaseButton>
      <BaseButton :tone="isRevealed ? 'navy' : 'paper'" :disabled="!isRevealed" @click="host.next()">
        <AppIcon name="next" />{{ state.round >= state.totalRounds ? 'Show results' : 'Next' }}
      </BaseButton>
      <BaseButton class="end" tone="red" @click="handleEnd"><AppIcon name="eject" />End game</BaseButton>
    </div>
  </div>
</template>

<style scoped>
.end {
  margin-left: auto;
}

@media (max-width: 640px) {
  .keys {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
  .keys > * {
    padding: 0 8px;
  }
  .end {
    grid-column: 1 / -1;
    margin: 0;
  }
}
</style>
