<script setup lang="ts">
import AppIcon, { type IconName } from '../../atoms/common/AppIcon.vue'

defineProps<{ icon: IconName; title: string; hint: string; tone: 'pink' | 'navy' | 'paper' }>()
</script>

<template>
  <button type="button" class="item" :class="tone">
    <AppIcon :name="icon" class="icon" />
    <span class="text">
      <span class="name">{{ title }}</span>
      <span class="hint">{{ hint }}</span>
    </span>
  </button>
</template>

<style scoped>
.item {
  width: 100%;
  min-height: 104px;
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 12px 24px;
  text-align: left;
  border: var(--outline);
  border-radius: 0;
  box-shadow: 8px 8px 0 var(--ink);
  cursor: pointer;
}
@media (hover: hover) {
  .item:hover {
    transform: translate(2px, 2px);
    box-shadow: 6px 6px 0 var(--ink);
  }
}
.item:active {
  transform: translate(8px, 8px);
  box-shadow: none;
}
.pink {
  background: var(--pink);
}
.navy {
  background: var(--navy);
  color: var(--cream);
}
.paper {
  background: var(--cream);
}
.icon {
  font-size: 1.8rem;
}
.text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.name {
  font-family: var(--font-display);
  font-size: 1.4rem;
  line-height: 1.2;
}

@media (max-width: 640px), (max-height: 600px) {
  .item {
    min-height: 60px;
    gap: 14px;
    padding: 6px 16px;
    box-shadow: 5px 5px 0 var(--ink);
  }
  .icon {
    font-size: 1.3rem;
  }
  .name {
    font-size: 1.1rem;
  }
  .hint {
    font-size: 0.85rem;
  }
}
</style>
