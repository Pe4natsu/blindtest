<script setup lang="ts">
import { computed } from 'vue'
import { plural } from '../../lib/plural'
import { MAX_POINTS } from '../../lib/session/protocol'
import type { SoloSession } from '../../lib/session/soloSession'
import BackButton from '../atoms/common/BackButton.vue'
import BaseButton from '../atoms/common/BaseButton.vue'
import ObiCard from '../molecules/common/ObiCard.vue'

const props = defineProps<{ session: SoloSession }>()

const state = computed(() => props.session.view.state!)
const player = computed(() => state.value.players[0])
</script>

<template>
  <ObiCard tone="red" word="SCORE">
    <h1 class="title big">Your score</h1>
    <p class="score">{{ player.score }}<span class="total"> / {{ state.totalRounds * MAX_POINTS }} points</span></p>
    <p>You found {{ plural(player.foundCount, 'song') }} out of {{ state.totalRounds }}.</p>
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
