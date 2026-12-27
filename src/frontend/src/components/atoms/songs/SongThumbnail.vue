<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { youtubeId } from '../../../lib/videos/media'
import AppIcon from '../common/AppIcon.vue'

const props = defineProps<{ url: string }>()

const videoId = computed(() => youtubeId(props.url.trim()))
const hasFailed = ref(false)
watch(videoId, () => (hasFailed.value = false))
</script>

<template>
  <span class="thumbnail">
    <!-- Lazy: a list can hold hundreds of songs, only the ones about to be seen are loaded. -->
    <img
      v-if="videoId && !hasFailed"
      :src="`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`"
      alt=""
      width="320"
      height="180"
      loading="lazy"
      decoding="async"
      referrerpolicy="no-referrer"
      @error="hasFailed = true"
    />
    <AppIcon v-else name="note" />
  </span>
</template>

<style scoped>
.thumbnail {
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 16 / 9;
  font-size: 1.4rem;
  color: var(--navy);
  background: var(--blush);
  border: var(--outline);
}
img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
