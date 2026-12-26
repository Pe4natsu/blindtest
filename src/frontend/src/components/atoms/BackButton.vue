<script setup lang="ts">
import AppIcon from './AppIcon.vue'
</script>

<template>
  <button type="button" class="back"><AppIcon name="back" /><slot>Back</slot></button>
</template>

<style scoped>
.back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 14px;
  font-weight: 700;
  white-space: nowrap;
  color: var(--cream);
  background: var(--ink);
  border: 0;
  border-radius: 0;
  cursor: pointer;
}
@media (hover: hover) {
  .back:hover {
    color: var(--pink);
  }
}

@media (max-width: 640px) {
  .back {
    padding: 0 10px;
    font-size: 0.9rem;
  }
}
</style>
