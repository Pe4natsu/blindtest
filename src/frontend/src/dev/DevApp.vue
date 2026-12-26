<script setup lang="ts">
import { computed, reactive, shallowRef, watch } from 'vue'
import ErrorBanner from '../components/molecules/ErrorBanner.vue'
import AppHeader from '../components/organisms/AppHeader.vue'
import GameView from '../components/pages/GameView.vue'
import HomeView from '../components/pages/HomeView.vue'
import LobbyView from '../components/pages/LobbyView.vue'
import ResultsView from '../components/pages/ResultsView.vue'
import SongEditorView from '../components/pages/SongEditorView.vue'
import type { Session } from '../lib/session'
import { createDevSession, DEV_SONGS, MAX_DEV_PLAYERS, STAGES, type Stage } from './devSession'
import { openInEditor, useAltClickToOpen } from './openSource'

const SCREENS = {
  home: { label: 'Home', file: 'components/pages/HomeView.vue' },
  songs: { label: 'Song list', file: 'components/pages/SongEditorView.vue' },
  lobby: { label: 'Lobby', file: 'components/pages/LobbyView.vue' },
  game: { label: 'Game', file: 'components/pages/GameView.vue' },
  results: { label: 'Results', file: 'components/pages/ResultsView.vue' },
  error: { label: 'Error', file: 'components/molecules/ErrorBanner.vue' },
} as const
type Screen = keyof typeof SCREENS

// Everything is in the URL, so a refresh or a bookmark shows the same thing.
const root = `${import.meta.env.BASE_URL}dev`
const path = location.pathname.slice(root.length + 1)
const query = new URLSearchParams(location.search)
const options = reactive({
  screen: (path in SCREENS ? path : 'home') as Screen,
  role: (query.get('role') === 'player' ? 'player' : 'host') as 'host' | 'player',
  stage: STAGES.find((s) => s === query.get('stage')) ?? ('Guessing' as Stage),
  players: Number(query.get('players')) || 5,
  /** Counts clicks on the screen buttons: each one starts the screen afresh. */
  visit: 0,
})

const session = shallowRef<Session | null>(null)
watch(
  options,
  ({ screen, role, stage, players }) => {
    const search = new URLSearchParams({ role, stage, players: String(players) })
    history.replaceState(null, '', `${root}/${screen}?${search}`)
    const isInRoom = screen === 'lobby' || screen === 'game' || screen === 'results'
    const playerCount = Math.min(MAX_DEV_PLAYERS, Math.max(2, players || 2))
    session.value = isInRoom ? createDevSession({ phase: screen, role, stage, playerCount }) : null
  },
  { immediate: true },
)

// The host's buttons work: follow the game to its next screen.
const current = computed<Screen>(() => {
  const phase = session.value?.view.state?.phase
  if (!phase) return options.screen
  if (phase === 'lobby') return 'lobby'
  return phase === 'ended' ? 'results' : 'game'
})
const viewKey = computed(() => Object.values(options).join())

function show(screen: Screen): void {
  options.screen = screen
  options.visit++
}

useAltClickToOpen()
</script>

<template>
  <nav class="tools" aria-label="Dev preview">
    <button
      v-for="(screen, name) in SCREENS"
      :key="name"
      type="button"
      :aria-pressed="current === name"
      @click="show(name)"
    >
      {{ screen.label }}
    </button>
    <template v-if="session">
      <label>As <select v-model="options.role"><option>host</option><option>player</option></select></label>
      <label v-if="options.screen === 'game'">
        Moment <select v-model="options.stage"><option v-for="s in STAGES" :key="s">{{ s }}</option></select>
      </label>
      <label>Players <input v-model.lazy.number="options.players" type="number" min="2" :max="MAX_DEV_PLAYERS" /></label>
    </template>
    <button type="button" class="open" @click="openInEditor(`src/${SCREENS[current].file}`)">Open this file</button>
    <span>Alt+click anything to open its file</span>
  </nav>

  <AppHeader :room-code="session && current !== 'lobby' ? 'K7M2Q' : undefined" :can-leave="session !== null" />
  <main :key="viewKey">
    <HomeView v-if="current === 'home'" initial-code="" @edit-songs="show('songs')" />
    <SongEditorView
      v-else-if="current === 'songs'"
      :list="{ songs: DEV_SONGS, source: 'made-up songs' }"
      @close="show('home')"
    />
    <div v-else-if="current === 'error'" class="errors">
      <ErrorBanner message="Connection to the host lost." :needs-password="false" can-retry />
      <ErrorBanner message="Wrong password." needs-password can-retry />
    </div>
    <template v-else-if="session">
      <LobbyView v-if="current === 'lobby'" :session="session" @edit-songs="show('songs')" />
      <GameView v-else-if="current === 'game'" :session="session" />
      <ResultsView v-else :session="session" />
    </template>
  </main>
</template>

<style scoped>
.errors {
  display: grid;
  gap: 32px;
}
.tools {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  padding: 8px 14px;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--cream);
  background: var(--ink);
  border: 2px solid var(--pink);
}
.tools button,
.tools select,
.tools input {
  min-height: 32px;
  padding: 0 8px;
  color: inherit;
  background: #35303f;
  border: 1px solid var(--muted);
}
.tools button {
  cursor: pointer;
}
.tools button[aria-pressed='true'] {
  color: var(--ink);
  background: var(--pink);
}
.tools input {
  width: 4.5em;
}
.open {
  margin-left: auto;
}
</style>
