<script setup lang="ts">
import cover from '../../../assets/bg-ai.png'

const version: string = import.meta.env.VITE_APP_VERSION
</script>

<template>
  <section class="cover">
    <img :src="cover" alt="A girl with headphones, eyes closed, enjoying the music" />
    <div class="band" aria-hidden="true">
      <span class="word">Home page</span>
      <span class="reference label">{{ version }}</span>
    </div>
    <span class="sticker" aria-hidden="true">Peanatsu</span>
    <div class="words">
      <h1>Guess the opening.</h1>
      <p>A blindtest for anime, game, movie and series.</p>
    </div>
  </section>
</template>

<style scoped>
.cover {
  position: relative;
  border: var(--outline);
  box-shadow: 8px 8px 0 var(--ink);
}

img {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  min-height: 210px;
  max-height: calc(100dvh - 140px);
  /* the whole page fits the screen */
  object-fit: cover;
  object-position: 62% 100%;
}

.band {
  position: absolute;
  inset: 0 auto 0 0;
  width: 92px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 22px 0;
  background: var(--cream);
  border-right: var(--outline);
}

.word {
  writing-mode: vertical-rl;
  font-family: var(--font-display);
  font-size: 2.6rem;
  line-height: 1.3;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--navy);
}

.reference {
  text-transform: none;
}

.sticker {
  position: absolute;
  top: 24px;
  right: -14px;
  padding: 10px 14px;
  font-family: var(--font-display);
  text-transform: uppercase;
  background: #e8505b;
  border: var(--outline);
  transform: rotate(8deg);
}

.words {
  position: absolute;
  left: 112px;
  right: 20px;
  bottom: 20px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

h1 {
  padding: 4px 12px;
  font-family: var(--font-display);
  font-weight: 400;
  font-size: 2.1rem;
  line-height: 1.15;
  background: var(--ink);
  color: var(--cream);
}

p {
  padding: 4px 12px;
  font-size: 0.95rem;
  font-weight: 700;
  background: var(--pink);
}

@media (max-width: 640px),
(max-height: 500px) {
  img {
    aspect-ratio: 4 / 3;
    max-height: min(40dvh, 100dvh - 390px); /* leaves room for the menu below it */
  }

  .band {
    width: 48px;
    padding: 14px 0;
  }

  .word {
    font-size: 1.4rem;
  }

  .reference {
    font-size: 0.65rem;
    letter-spacing: 0;
  }

  .sticker {
    top: 14px;
    right: -6px;
    padding: 6px 10px;
    font-size: 0.8rem;
  }

  .words {
    left: 58px;
    right: 10px;
    bottom: 10px;
  }

  h1 {
    font-size: 1.2rem;
  }

  p {
    font-size: 0.8rem;
  }
}

/* No room for the cover next to the menu: only the version stays. */
@media (max-width: 640px) and (max-height: 600px),
(min-width: 520px) and (max-height: 380px) {
  .cover {
    border: 0;
    box-shadow: none;
  }

  img,
  .word,
  .sticker,
  .words {
    display: none;
  }

  .band {
    position: static;
    width: auto;
    padding: 0;
    background: none;
    border: 0;
  }

  .reference {
    padding: 2px 8px;
    background: var(--cream);
  }
}
</style>
