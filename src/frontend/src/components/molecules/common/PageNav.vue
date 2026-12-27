<script setup lang="ts">
import { PAGE_SIZES } from '../../../composables/usePagination'
import AppIcon from '../../atoms/common/AppIcon.vue'
import BaseButton from '../../atoms/common/BaseButton.vue'

/** `label` tells two of these apart when they are on the same page. */
defineProps<{ pageCount: number; label: string }>()
const page = defineModel<number>('page', { required: true })
const size = defineModel<number>('size', { required: true })
</script>

<template>
  <nav class="pages" :aria-label="label">
    <div class="turn">
      <BaseButton size="small" title="Previous page" aria-label="Previous page" :disabled="page <= 1" @click="page--">
        <AppIcon name="play" class="previous" />
      </BaseButton>
      <label>
        Page
        <select v-model="page">
          <option v-for="n in pageCount" :key="n" :value="n">{{ n }}</option>
        </select>
        of {{ pageCount }}
      </label>
      <BaseButton size="small" title="Next page" aria-label="Next page" :disabled="page >= pageCount" @click="page++">
        <AppIcon name="play" />
      </BaseButton>
    </div>
    <label>
      Songs per page
      <select v-model="size">
        <option v-for="n in PAGE_SIZES" :key="n" :value="n">{{ n }}</option>
      </select>
    </label>
  </nav>
</template>

<style scoped>
.pages,
.turn {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
}
.pages {
  justify-content: space-between;
}
label {
  font-weight: 700;
  white-space: nowrap;
}
select {
  height: 44px;
  margin: 0 4px;
  padding: 0 8px;
  font: inherit;
  color: inherit;
  background: white;
  border: var(--outline);
  border-radius: 0;
}
.previous {
  transform: scaleX(-1);
}

@media (max-width: 640px) {
  .turn {
    flex-wrap: nowrap;
    gap: 8px;
  }
  .turn > button {
    padding: 0 12px;
  }
}
</style>
