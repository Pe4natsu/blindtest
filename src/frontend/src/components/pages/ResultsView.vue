<script setup lang="ts">
import { computed } from 'vue'
import cover from '../../assets/bg-ai.png'
import { plural } from '../../lib/plural'
import { MAX_POINTS } from '../../lib/session/protocol'
import { rankPlayers } from '../../lib/game/ranking'
import type { Session } from '../../lib/session/session'
import BackButton from '../atoms/common/BackButton.vue'
import BaseButton from '../atoms/common/BaseButton.vue'
import ObiCard from '../molecules/common/ObiCard.vue'
import PaperCard from '../molecules/common/PaperCard.vue'
import RankingChart from '../organisms/game/RankingChart.vue'

const props = defineProps<{ session: Session }>()

const state = computed(() => props.session.view.state!)
const host = computed(() => (props.session.role === 'host' ? props.session : null))
const ranking = computed(() => rankPlayers(state.value.players))
const bestScore = computed(() => ranking.value[0].player.score)
const winners = computed(() => ranking.value.filter((r) => r.rank === 1).map((r) => r.player))
</script>

<template>
  <div class="layout">
    <ObiCard tone="red" word="RANKING">
      <template #band><span class="label">Final</span></template>
      <div class="heading">
        <h1 class="title big">Tonight's chart</h1>
        <span class="label">{{ state.totalRounds }} {{ state.totalRounds === 1 ? 'song' : 'songs' }}</span>
      </div>
      <RankingChart :ranking="ranking" :my-id="session.view.myId" />
      <div v-if="host" class="row">
        <BaseButton tone="pink" size="large" @click="host.start()">Start a new game</BaseButton>
        <BackButton @click="host.backToLobby()">Back to the lobby</BackButton>
      </div>
      <p v-else>Waiting for the host…</p>
    </ObiCard>

    <aside v-if="bestScore > 0">
      <PaperCard class="winner">
        <img :src="cover" alt="" />
        <span class="label">Number one</span>
        <h2 class="title big">{{ winners.map((p) => p.name).join(' & ') }}</h2>
        <p>{{ plural(bestScore, 'point') }} out of {{ state.totalRounds * MAX_POINTS }}</p>
        <p v-if="winners.length === 1">{{ plural(winners[0].foundCount, 'song') }} found out of {{ state.totalRounds }}</p>
      </PaperCard>
    </aside>
  </div>
</template>

<style scoped>
.heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
}
.winner {
  gap: 6px;
}
img {
  display: block;
  width: calc(100% + 44px);
  margin: -22px -22px 12px;
  aspect-ratio: 1;
  object-fit: cover;
  object-position: 50% 100%;
  border-bottom: var(--outline);
}
</style>
