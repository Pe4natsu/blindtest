<script setup lang="ts">
/** `level` goes from 0 (empty) to 1 (full). */
defineProps<{ level: number; isUrgent: boolean }>()

const BARS = 16
</script>

<template>
  <div class="meter" :class="{ urgent: isUrgent }" aria-hidden="true">
    <span
      v-for="n in BARS"
      :key="n"
      :class="{ on: n <= Math.ceil(level * BARS) }"
      :style="{ height: `${10 + n * 1.1}px` }"
    />
  </div>
</template>

<style scoped>
.meter {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 28px;
}
span {
  width: 7px;
  border: 1.5px solid var(--ink);
}
.on {
  background: var(--pink);
}
.urgent .on {
  background: var(--red);
}
</style>
