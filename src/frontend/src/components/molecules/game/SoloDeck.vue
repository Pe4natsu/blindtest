<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import type { PublicState } from '../../../lib/session/protocol'
import type { SoloSession } from '../../../lib/session/soloSession'
import AppIcon from '../../atoms/common/AppIcon.vue'
import BaseButton from '../../atoms/common/BaseButton.vue'

const props = defineProps<{ session: SoloSession; state: PublicState }>()

const isRevealed = computed(() => props.state.phase === 'revealed')
const nextButton = useTemplateRef<InstanceType<typeof BaseButton>>('next')

// Enter goes on to the next song after a correct answer. Not when the time runs out: the player
// may be about to press Enter for their answer, and would skip the reveal.
watch(isRevealed, async (value) => {
  if (!value || props.state.players[0].status !== 'found') return
  await nextTick()
  nextButton.value?.$el.focus({ preventScroll: true })
})

function handleEnd(): void {
  if (confirm('End the game now? The songs left will not be played.')) props.session.endGame()
}
</script>

<template>
  <div class="divided">
    <div class="row">
      <BaseButton v-if="isRevealed" ref="next" tone="navy" @click="session.next()">
        <AppIcon name="next" />{{ state.round >= state.totalRounds ? 'Show my score' : 'Next song' }}
      </BaseButton>
      <template v-else>
        <BaseButton @click="session.play()"><AppIcon name="replay" />Replay</BaseButton>
        <BaseButton @click="session.reveal()"><AppIcon name="reveal" />Give up</BaseButton>
      </template>
      <BaseButton class="end" tone="red" @click="handleEnd"><AppIcon name="eject" />End game</BaseButton>
    </div>
  </div>
</template>

<style scoped>
.end {
  margin-left: auto;
}
</style>
