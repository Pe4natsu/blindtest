<script setup lang="ts">
/** A card wearing an "obi": the printed paper band around a CD. */
defineProps<{ tone: 'navy' | 'pink' | 'red'; word: string }>()
</script>

<template>
  <section class="card">
    <div class="band" :class="tone">
      <div v-if="$slots.band" class="top"><slot name="band" /></div>
      <span class="word">{{ word }}</span>
    </div>
    <div class="body"><slot /></div>
  </section>
</template>

<style scoped>
.card {
  display: flex;
  background: var(--cream);
  border: var(--outline);
  box-shadow: 8px 8px 0 var(--ink);
}
.band {
  width: 84px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 20px 0;
  border-right: var(--outline);
}
.top {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.word {
  writing-mode: vertical-rl;
  font-family: var(--font-display);
  font-size: 1.4rem;
  letter-spacing: 0.12em;
}
.navy {
  background: var(--navy);
  color: var(--cream);
}
.navy .word,
.navy :deep(.label) {
  color: var(--pink);
}
.pink {
  background: var(--pink);
  color: var(--navy);
}
.red {
  background: var(--red);
  color: var(--cream);
}
.red :deep(.label) {
  color: var(--cream);
}
.body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding: 28px;
}

@media (max-width: 640px) {
  .card {
    flex-direction: column;
  }
  .band {
    width: 100%;
    flex-direction: row;
    gap: 10px;
    padding: 10px 18px;
    border-right: 0;
    border-bottom: var(--outline);
  }
  .top {
    flex-direction: row;
    align-items: baseline;
    gap: 6px;
  }
  .word {
    writing-mode: horizontal-tb;
    font-size: clamp(0.8rem, 4vw, 1rem);
    letter-spacing: 0.06em;
  }
  .body {
    padding: 18px;
  }
}
</style>
