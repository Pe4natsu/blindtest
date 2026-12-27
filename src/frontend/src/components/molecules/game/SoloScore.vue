<script setup lang="ts">
import type { PublicState } from '../../../lib/session/protocol'
import PaperCard from '../common/PaperCard.vue'

defineProps<{ state: PublicState }>()
</script>

<template>
  <PaperCard>
    <h2 class="title">Score</h2>
    <p class="score">{{ state.players[0].score }}</p>
    <p class="label">{{ state.players[0].score === 1 ? 'point' : 'points' }}</p>
  </PaperCard>
</template>

<style scoped>
.score {
  font-family: var(--font-display);
  font-size: 3.4rem;
  line-height: 1;
  color: var(--navy);
}
</style>
