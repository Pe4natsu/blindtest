<script setup lang="ts">
defineProps<{ isPlaying: boolean }>()

const HEIGHTS = [35, 95, 60, 100, 45, 90, 70]
</script>

<template>
  <div class="bars" :class="{ playing: isPlaying }" aria-hidden="true">
    <span
      v-for="(height, i) in HEIGHTS"
      :key="i"
      :style="{ height: `${height}%`, animationDelay: `${-i * 0.37}s` }"
    />
  </div>
</template>

<style scoped>
.bars {
  display: flex;
  align-items: flex-end;
  gap: 6px;
  width: 100%;
  max-width: 120px;
  height: 56px;
}
span {
  flex: 1;
  background: var(--pink);
  transform: scaleY(0.12);
  transform-origin: bottom;
}
.playing span {
  transform: none;
  animation: bounce 0.9s ease-in-out infinite;
}
@keyframes bounce {
  50% {
    transform: scaleY(0.3);
  }
}
</style>
