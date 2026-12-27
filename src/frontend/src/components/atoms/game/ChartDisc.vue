<script setup lang="ts">
defineProps<{ rank: 1 | 2 | 3 }>()

const METALS = {
  1: { name: 'Gold disc', color: '#f2c230' },
  2: { name: 'Silver disc', color: '#c9cdd6' },
  3: { name: 'Bronze disc', color: '#c98348' },
} as const
</script>

<template>
  <svg viewBox="0 0 52 52" role="img" :aria-label="METALS[rank].name">
    <circle cx="26" cy="26" r="24" :fill="METALS[rank].color" stroke="#1a1720" stroke-width="2" />
    <path d="M26 2a24 24 0 0 1 21 13L26 26ZM26 50A24 24 0 0 1 5 37l21-11Z" fill="white" opacity=".55" />
    <circle cx="26" cy="26" r="8" fill="#fbf1e6" stroke="#1a1720" stroke-width="2" />
  </svg>
</template>
