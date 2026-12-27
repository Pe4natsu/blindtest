<script setup lang="ts">
import { plural } from '../../../lib/plural'
import type { PlayerInfo } from '../../../lib/session/protocol'
import AppIcon from '../../atoms/common/AppIcon.vue'
import FitText from '../../atoms/common/FitText.vue'
import PaperCard from '../../molecules/common/PaperCard.vue'

const props = defineProps<{ players: PlayerInfo[]; myId: string; showScores?: boolean; isTimeUp?: boolean }>()

function isOutOfTime(player: PlayerInfo): boolean {
  return !!props.isTimeUp && (player.status === 'idle' || player.status === 'wrong')
}

function roundStatus(player: PlayerInfo): string {
  if (!player.connected) return 'Offline'
  if (isOutOfTime(player)) return "Time's up"
  if (player.status === 'wrong') return 'Not found'
  if (player.status === 'gaveUp') return 'Gave up'
  if (player.status !== 'found') return ''
  if (player.foundAfterMs === undefined) return 'Found it'
  return `Found in ${(player.foundAfterMs / 1000).toFixed(1)} s, +${player.points}`
}
</script>

<template>
  <PaperCard>
    <div class="heading">
      <h2 class="title">Players</h2>
      <span class="label">{{ players.length }} {{ players.length === 1 ? 'player' : 'players' }}</span>
    </div>
    <ol>
      <li v-for="(player, i) in players" :key="player.id" class="player"
        :class="{ me: player.id === myId, offline: !player.connected }" :aria-current="player.id === myId || undefined">
        <span class="number" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
        <FitText class="name" :text="player.name">
          <span v-if="player.isHost" class="host" role="img" aria-label="Host" title="Host"><AppIcon name="crown" /></span>
          <span class="dots" aria-hidden="true" />
        </FitText>
        <span v-if="showScores" class="score">{{ plural(player.score, 'pt') }}</span>
        <span v-else class="label">Joined</span>
        <span v-if="showScores && roundStatus(player)" class="details">
          <span class="status" :class="player.connected && (isOutOfTime(player) ? 'out' : player.status)">
            {{ roundStatus(player) }}
          </span>
        </span>
      </li>
    </ol>
  </PaperCard>
</template>

<style scoped>
.heading {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
}

ol {
  list-style: none;
  margin: 0 -10px;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.player {
  display: flex;
  flex-wrap: wrap; /* only the details go to a second line */
  align-items: baseline;
  column-gap: 8px;
  padding: 5px 10px;
}

.me {
  background: var(--pink);
}

.number,
.score,
.details {
  font-family: var(--font-mono);
}

.number {
  font-size: 0.8rem;
  color: var(--navy);
}

.name {
  font-weight: 700;
}

.offline .name {
  color: var(--muted);
  text-decoration: line-through;
}

.host {
  align-self: center;
  display: flex;
  margin-left: 6px;
  color: var(--navy);
}

.dots {
  flex: 1;
  margin-left: 8px;
  border-bottom: 2px dotted var(--navy);
  transform: translateY(-4px);
}

.score {
  white-space: nowrap;
  font-weight: 500;
}

.details {
  flex-basis: 100%;
  display: flex;
  padding-left: 1.75rem;
  font-size: 0.75rem;
  color: var(--ink);
}
.status.found,
.status.wrong,
.status.gaveUp,
.status.out {
  padding: 1px 6px;
}
.status.found {
  background: var(--green);
}
.status.gaveUp,
.status.out {
  background: var(--ink);
  color: var(--cream);
}
.status.wrong {
  background: var(--red);
  color: var(--cream);
}
</style>
