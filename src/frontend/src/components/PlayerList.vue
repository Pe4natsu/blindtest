<script setup lang="ts">
import { computed } from 'vue'
import type { PlayerInfo } from '../lib/protocol'

const props = defineProps<{
  players: PlayerInfo[]
  myId: string
  /** Sort by score and show ranks (end of game). */
  ranked?: boolean
  showScores?: boolean
}>()

const list = computed(() =>
  props.ranked ? props.players.slice().sort((a, b) => b.score - a.score) : props.players,
)

function rank(player: PlayerInfo): number {
  return props.players.filter((p) => p.score > player.score).length + 1
}

function seconds(ms: number): string {
  return (ms / 1000).toFixed(1)
}
</script>

<template>
  <ul class="players">
    <li v-for="player in list" :key="player.id" class="player" :class="{ me: player.id === myId, offline: !player.connected }">
      <div class="username">
        <span v-if="ranked" class="rank">#{{ rank(player) }}</span>
        {{ player.name }}
        <span v-if="player.isHost" title="Host">👑</span>
      </div>
      <div v-if="showScores" class="score">Score: {{ player.score }}</div>
      <div v-if="!player.connected" class="status offline-label">offline</div>
      <!-- Round statuses are meaningless on the final ranking. -->
      <template v-else-if="!ranked">
        <div v-if="player.status === 'found'" class="status found">
          has found<template v-if="player.foundAfterMs !== undefined"> in {{ seconds(player.foundAfterMs) }} s</template>
        </div>
        <div v-else-if="player.status === 'wrong'" class="status wrong">has not found</div>
      </template>
    </li>
  </ul>
</template>

<style scoped>
.players {
  list-style: none;
  padding: 0;
  margin: 1rem auto;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1rem;
}
.player {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  min-width: 120px;
  background: white;
  padding: 1rem 1.25rem;
  border-radius: 10px;
}
.player.me {
  outline: 3px solid #4c63af;
}
.player.offline {
  opacity: 0.5;
}
.username {
  font-weight: bold;
}
.rank {
  color: #4c63af;
  margin-right: 0.25rem;
}
.found {
  color: green;
}
.wrong {
  color: #c00;
}
.offline-label {
  color: #666;
  font-style: italic;
}
</style>
