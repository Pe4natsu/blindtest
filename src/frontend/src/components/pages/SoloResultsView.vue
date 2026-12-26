<script setup lang="ts">
import { computed } from 'vue'
import type { SoloSession } from '../../lib/soloSession'
import BackButton from '../atoms/BackButton.vue'
import BaseButton from '../atoms/BaseButton.vue'
import ObiCard from '../molecules/ObiCard.vue'

const props = defineProps<{ session: SoloSession }>()

const state = computed(() => props.session.view.state!)
const score = computed(() => state.value.players[0].score)
</script>

<template>
  <ObiCard tone="red" word="SCORE">
    <h1 class="title big">Your score</h1>
    <p class="score">{{ score }}<span class="total"> / {{ state.totalRounds }}</span></p>
    <p>You found {{ score }} {{ score === 1 ? 'song' : 'songs' }} out of {{ state.totalRounds }}.</p>
    <div class="row">
      <BaseButton tone="pink" size="large" @click="session.start()">Play again</BaseButton>
      <BackButton @click="session.backToLobby()">Back to the options</BackButton>
    </div>
  </ObiCard>
</template>

<style scoped>
.score {
  font-family: var(--font-display);
  font-size: clamp(4rem, 18vw, 7rem);
  line-height: 1;
  color: var(--navy);
}
.total {
  font-size: 0.45em;
}
</style>
