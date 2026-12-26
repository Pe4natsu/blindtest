<script setup lang="ts">
import { computed } from 'vue'
import type { PublicState } from '../../lib/protocol'
import PaperCard from './PaperCard.vue'

const props = defineProps<{ state: PublicState }>()

const played = computed(() => props.state.round - (props.state.phase === 'revealed' ? 0 : 1))
</script>

<template>
  <PaperCard>
    <h2 class="title">Score</h2>
    <p class="score">{{ state.players[0].score }}</p>
    <p class="label">out of {{ played }} played</p>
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
