<script setup lang="ts">
withDefaults(defineProps<{ tone?: 'cream' | 'navy' }>(), { tone: 'cream' })
</script>

<template>
  <section class="paper" :class="tone"><slot /></section>
</template>

<style scoped>
.paper {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 22px;
  border: var(--outline);
  box-shadow: 8px 8px 0 var(--ink);
}
.cream {
  background: var(--cream);
}
.navy {
  --focus: var(--pink);

  background: var(--navy);
  color: var(--cream);
}
.navy :deep(.title) {
  color: var(--cream);
}
.navy :deep(.label) {
  color: var(--pink);
}
.navy :deep(.input) {
  color: var(--ink);
}
</style>
