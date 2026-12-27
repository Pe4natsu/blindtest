<script setup lang="ts">
import BackButton from '../../atoms/common/BackButton.vue'
import BaseButton from '../../atoms/common/BaseButton.vue'

defineProps<{ error: string | null; removed: string | null; status: string }>()
const emit = defineEmits<{ undo: []; save: []; use: []; close: [] }>()
</script>

<template>
  <div class="bar">
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else-if="removed !== null" role="status">
      Removed {{ removed }}. <button type="button" class="undo" @click="emit('undo')">Undo</button>
    </p>
    <p v-else role="status">{{ status }}</p>
    <div class="row">
      <BaseButton tone="red" @click="emit('save')">Save as .json</BaseButton>
      <BaseButton tone="navy" @click="emit('use')">Use this list</BaseButton>
      <BackButton @click="emit('close')" />
    </div>
  </div>
</template>

<style scoped>
/* Stays at the bottom of the screen: saving must not need scrolling past hundreds of songs. */
.bar {
  position: sticky;
  bottom: 0;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 20px;
  padding: 14px 0;
  background: var(--cream);
  border-top: 2px dashed var(--navy);
}
p {
  overflow-wrap: anywhere;
}
p:empty {
  display: none;
}
.row {
  margin-left: auto;
}
.undo {
  min-height: 44px;
  padding: 0 8px;
  font-weight: 700;
  text-decoration: underline;
  color: var(--navy);
  background: none;
  border: 0;
  cursor: pointer;
}

@media (max-width: 640px) {
  .bar {
    padding: 10px 0;
  }
  .row {
    flex: 1;
    flex-wrap: nowrap;
    gap: 8px;
  }
  .row > * {
    flex: 1 1 auto;
    padding: 0 6px;
    font-size: 0.9rem;
  }
}
</style>
