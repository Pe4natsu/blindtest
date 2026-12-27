<script setup lang="ts">
import dance from '../../../assets/ai-hoshino-dance.webp'
import still from '../../../assets/ai-hoshino-still.webp'

defineProps<{ isPlaying: boolean }>()
</script>

<template>
  <!-- An animated picture can't be paused, so its first frame stays underneath and shows when the song stops. -->
  <div class="dancer" aria-hidden="true">
    <img :src="still" alt="" />
    <img v-show="isPlaying" class="dance" :src="dance" alt="" />
  </div>
</template>

<style scoped>
/* The background is almost white: brightening makes it pure white, and multiplying by white
   leaves the panel's own colour. */
.dancer {
  position: relative;
  mix-blend-mode: multiply;
}
img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: 50% 100%;
  background: white;
  filter: brightness(1.08);
}

@media (prefers-reduced-motion: reduce) {
  .dance {
    display: none;
  }
}
</style>
