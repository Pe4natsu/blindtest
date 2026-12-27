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
  solo: { d: 'M8 1.5a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4ZM1.8 15a6.2 6.2 0 0 1 12.4 0Z' },
  crown: { d: 'M1 3.5 4.7 7 8 1.5 11.3 7 15 3.5 13.6 11H2.4ZM2.4 12.3h11.2v2.2H2.4Z' },
  group: { d: 'M5.5 3a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2ZM.4 14.5a5.1 5.1 0 0 1 10.2 0ZM11.4 4a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4ZM12 14.5h3.7a4.3 4.3 0 0 0-5-4.6 6.6 6.6 0 0 1 1.3 4.6Z' },
  edit: { d: 'M1.5 14.5l1-4L11 2l3 3-8.5 8.5Z' },
  open: { d: 'M7 3H2.5v10.5H13V9M9.5 2H14v4.5M14 2 7 9', isStroke: true },
  trash: { d: 'M1.5 4h13M5.5 4V1.5h5V4M3.5 4l.7 10.5h7.6L12.5 4M6.5 7v4.5M9.5 7v4.5', isStroke: true },
  back: { d: 'M8.5 2.5 3 8l5.5 5.5M3 8h11.5', isStroke: true },
  up: { d: 'M8 3l6 10H2Z' },
  down: { d: 'M8 13 2 3h12Z' },
  help: { d: 'M4.8 5.2a3.2 3.2 0 1 1 4.6 2.9C8.4 8.6 8 9.2 8 10.6M8 12.6v2.2', isStroke: true },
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
