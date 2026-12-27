<script setup lang="ts">
import { plural } from '../../../lib/plural'
import type { RankedPlayer } from '../../../lib/game/ranking'
import AppIcon, { type IconName } from '../../atoms/common/AppIcon.vue'
import ChartDisc from '../../atoms/game/ChartDisc.vue'

defineProps<{ ranking: RankedPlayer[]; myId: string }>()

function arrow(moved: number): IconName {
  if (moved === 0) return 'same'
  return moved > 0 ? 'up' : 'down'
}

</script>

<template>
  <ol>
    <li v-for="{ player, rank, moved } in ranking" :key="player.id" class="player" :class="{ me: player.id === myId }">
      <span class="rank">{{ rank }}</span>
      <span class="disc"><ChartDisc v-if="rank === 1 || rank === 2 || rank === 3" :rank="rank" /></span>
      <span class="name">
        {{ player.name }}
        <span v-if="player.id === myId" class="label">You</span>
        <span v-if="!player.connected" class="label">Offline</span>
      </span>
      <span class="move"><AppIcon :name="arrow(moved)" /><span class="direction">{{ arrow(moved) }}</span>{{ Math.abs(moved) || '' }}</span>
      <span class="result">
        <span class="score">{{ plural(player.score, 'pt') }}</span>
        <span class="count">{{ plural(player.foundCount, 'song') }} found</span>
      </span>
    </li>
  </ol>
</template>

<style scoped>
ol {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: var(--outline);
}
.player {
  display: flex;
  align-items: center;
  gap: 18px;
  min-height: 76px;
  padding: 10px 12px;
  border-bottom: var(--outline);
}
.me {
  background: var(--pink);
}
.rank {
  min-width: 44px;
  text-align: center;
  font-family: var(--font-display);
  font-size: 2.1rem;
  line-height: 1;
  color: var(--navy);
}
.disc {
  display: flex;
  width: 52px;
  flex-shrink: 0;
}
.name {
  flex: 1;
  min-width: 0;
  font-size: 1.3rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}
.move {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 84px;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--navy);
}
.result {
  min-width: 112px;
  display: flex;
  flex-direction: column;
  text-align: right;
  font-family: var(--font-mono);
}
.score {
  font-size: 1.6rem;
  font-weight: 500;
  line-height: 1.2;
}
.count {
  font-size: 0.8rem;
}

@media (max-width: 640px) {
  .player {
    gap: 8px;
    padding: 8px 6px;
  }
  .rank {
    min-width: 30px;
    font-size: 1.6rem;
  }
  .disc {
    width: 36px;
  }
  .name {
    font-size: 1.05rem;
  }
  .move {
    min-width: 0;
    gap: 3px;
  }
  .result {
    min-width: 76px;
  }
  .score {
    font-size: 1.25rem;
  }
  .count {
    font-size: 0.7rem;
  }
  /* The arrow is enough; the word stays for screen readers. */
  .direction {
    position: absolute;
    clip-path: inset(50%);
  }
}
</style>
