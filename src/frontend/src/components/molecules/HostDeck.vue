<script setup lang="ts">
import type { PublicState } from '../../lib/protocol'
import type { HostSession } from '../../lib/session'
import AppIcon from '../atoms/AppIcon.vue'
import BaseButton from '../atoms/BaseButton.vue'

const props = defineProps<{ host: HostSession; state: PublicState }>()

function handleEnd(): void {
  if (confirm('End the game now? The songs left will not be played.')) props.host.endGame()
}
</script>

<template>
  <div class="divided">
    <span class="label">Host deck</span>
    <div class="row keys">
      <BaseButton tone="navy" :disabled="state.phase !== 'round' || state.playback !== null" @click="host.play()">
        <AppIcon name="play" />Play
      </BaseButton>
      <BaseButton :disabled="state.phase !== 'round' || state.playback === null" @click="host.play()">
        <AppIcon name="replay" />Replay
      </BaseButton>
      <BaseButton :disabled="state.phase !== 'round'" @click="host.reveal()">
        <AppIcon name="reveal" />Reveal
      </BaseButton>
      <BaseButton :disabled="state.phase !== 'revealed'" @click="host.next()">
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
