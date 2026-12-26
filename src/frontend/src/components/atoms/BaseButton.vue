<script setup lang="ts">
withDefaults(defineProps<{ tone?: 'pink' | 'navy' | 'paper' | 'red'; size?: 'small' | 'normal' | 'large' }>(), {
  tone: 'paper',
  size: 'normal',
})
</script>

<template>
  <button type="button" class="button" :class="[tone, size]"><slot /></button>
</template>

<style scoped>
.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 18px;
  font-weight: 700;
  border: var(--outline);
  border-radius: 0;
  box-shadow: 4px 4px 0 var(--ink);
  cursor: pointer;
}
@media (hover: hover) {
  .button:hover:not(:disabled) {
    transform: translate(1px, 1px);
    box-shadow: 3px 3px 0 var(--ink);
  }
}
.button:active:not(:disabled) {
  transform: translate(4px, 4px);
  box-shadow: none;
}
.button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  box-shadow: none;
}
.small {
  min-height: 44px;
  padding: 0 16px;
  font-size: 0.9rem;
}
.large {
  min-height: 56px;
  padding: 0 26px;
  font-family: var(--font-display);
  font-weight: 400;
  font-size: 1.1rem;
}
.paper {
  background: var(--cream);
  color: var(--ink);
}
.pink {
  background: var(--pink);
  color: var(--ink);
}
.navy {
  background: var(--navy);
  color: var(--cream);
}
.red {
  background: var(--red);
  color: var(--cream);
}
</style>
