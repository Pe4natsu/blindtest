<script setup lang="ts">
import AppIcon from '../common/AppIcon.vue'
</script>

<template>
  <p class="prompt" role="status">Ad: press Skip in the video<AppIcon name="up" /></p>
</template>

<style scoped>
.prompt {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 8px 0;
  padding: 4px 12px;
  background: var(--pink);
  border: var(--outline);
  color: var(--ink);
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
}
</style>
