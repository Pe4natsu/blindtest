<script setup lang="ts">
import BackButton from '../../atoms/common/BackButton.vue'

/** Without a `leaveLabel`, there is nothing to leave. */
defineProps<{ leaveLabel?: string }>()
const emit = defineEmits<{ leave: [] }>()
</script>

<template>
  <header class="header">
    <span class="brand">Blindtest</span>
    <BackButton v-if="leaveLabel" class="leave" @click="emit('leave')">{{ leaveLabel }}</BackButton>
  </header>
</template>

<style scoped>
.header {
  --focus: var(--cream);

  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.brand {
  padding: 9px 14px;
  font-family: var(--font-display);
  font-size: 1.6rem;
  line-height: 1;
  text-transform: uppercase;
  background: var(--ink);
  color: var(--cream);
}
.leave {
  margin-left: auto;
}

@media (max-width: 640px) {
  .header {
    gap: 8px;
  }
  .brand {
    padding: 9px 10px;
    font-size: 1rem;
  }
}
</style>
