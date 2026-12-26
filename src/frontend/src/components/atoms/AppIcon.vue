<script setup lang="ts">
const ICONS = {
  play: { d: 'M3 2 14 8 3 14Z' },
  replay: { d: 'M3 8a5 5 0 1 0 2-4M5 1v3.5h3.5', isStroke: true },
  reveal: { d: 'M3 3h10v10H3Z' },
  next: { d: 'M2 2l8 6-8 6ZM11 2h3v12h-3Z' },
  eject: { d: 'M8 2l6 7H2ZM2 11h12v3H2Z' },
  note: { d: 'M5 2.5 14 1v10.2a2.3 2.3 0 1 1-1.8-2.2V4.4L6.8 5.3v7.5A2.3 2.3 0 1 1 5 10.6Z' },
  lock: { d: 'M2.5 7.5h11v7h-11ZM5 7.5V5a3 3 0 0 1 6 0v2.5', isStroke: true },
  volume: { d: 'M2 6h3l4-3.5v11L5 10H2ZM11.5 5.5a4 4 0 0 1 0 5', isStroke: true },
  up: { d: 'M8 3l6 10H2Z' },
  down: { d: 'M8 13 2 3h12Z' },
  same: { d: 'M2 7h12v2.5H2Z' },
} as const satisfies Record<string, { d: string; isStroke?: true }>

export type IconName = keyof typeof ICONS

const props = defineProps<{ name: IconName }>()
</script>

<template>
  <svg class="icon" :class="{ stroke: 'isStroke' in ICONS[props.name] }" viewBox="0 0 16 16" aria-hidden="true">
    <path :d="ICONS[props.name].d" />
  </svg>
</template>

<style scoped>
.icon {
  width: 1em;
  height: 1em;
  flex-shrink: 0;
  fill: currentcolor;
}
.stroke {
  fill: none;
  stroke: currentcolor;
  stroke-width: 2;
}
</style>
