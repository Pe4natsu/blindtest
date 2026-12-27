<script setup lang="ts">
import { computed, reactive, shallowRef, watch } from 'vue'
import ErrorBanner from '../components/molecules/common/ErrorBanner.vue'
import AppHeader from '../components/organisms/common/AppHeader.vue'
import HomeView from '../components/pages/HomeView.vue'
import SessionView from '../components/pages/SessionView.vue'
import SongEditorView from '../components/pages/SongEditorView.vue'
import TutorialView from '../components/pages/TutorialView.vue'
import type { Session } from '../lib/session/session'
import { createDevSession, DEV_SONGS, MAX_DEV_PLAYERS, ROLES, STAGES, type Role, type Stage } from './devSession'
import { openInEditor, useAltClickToOpen } from './openSource'

const SCREENS = {
  home: { label: 'Home', file: 'components/pages/HomeView.vue' },
  tutorial: { label: 'Tutorial', file: 'components/pages/TutorialView.vue' },
  songs: { label: 'Song list', file: 'components/pages/SongEditorView.vue' },
  lobby: { label: 'Lobby', file: 'components/pages/LobbyView.vue' },
  game: { label: 'Game', file: 'components/pages/GameView.vue' },
  results: { label: 'Results', file: 'components/pages/ResultsView.vue' },
  error: { label: 'Error', file: 'components/molecules/common/ErrorBanner.vue' },
} as const
type Screen = keyof typeof SCREENS

// Everything is in the URL, so a refresh or a bookmark shows the same thing.
const root = `${import.meta.env.BASE_URL}dev`
const path = location.pathname.slice(root.length + 1)
const query = new URLSearchParams(location.search)
const options = reactive({
  screen: (path in SCREENS ? path : 'home') as Screen,
  role: ROLES.find((r) => r === query.get('role')) ?? ('host' as Role),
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
const file = computed(() => {
  if (options.role === 'solo' && current.value === 'lobby') return 'components/pages/SoloSetupView.vue'
  if (options.role === 'solo' && current.value === 'results') return 'components/pages/SoloResultsView.vue'
  return SCREENS[current.value].file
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
      <label>As <select v-model="options.role"><option v-for="r in ROLES" :key="r">{{ r }}</option></select></label>
      <label v-if="options.screen === 'game'">
        Moment <select v-model="options.stage"><option v-for="s in STAGES" :key="s">{{ s }}</option></select>
      </label>
      <label v-if="options.role !== 'solo'">
        Players <input v-model.lazy.number="options.players" type="number" min="2" :max="MAX_DEV_PLAYERS" />
      </label>
    </template>
    <button type="button" class="open" @click="openInEditor(`src/${file}`)">Open this file</button>
    <span>Alt+click anything to open its file</span>
  </nav>

  <AppHeader :leave-label="session ? (options.role === 'solo' ? 'Back to menu' : 'Leave room') : undefined" />
  <main :key="viewKey">
    <HomeView v-if="current === 'home'" initial-code="" @edit-songs="show('songs')" @tutorial="show('tutorial')" />
    <TutorialView v-else-if="current === 'tutorial'" @close="show('home')" />
    <SongEditorView
      v-else-if="current === 'songs'"
      :list="{ songs: DEV_SONGS, source: 'made-up songs' }"
      @close="show('home')"
    />
    <div v-else-if="current === 'error'" class="errors">
      <ErrorBanner message="Connection to the host lost." :needs-password="false" can-retry />
      <ErrorBanner message="Wrong password." needs-password can-retry />
    </div>
    <SessionView v-else-if="session" :session="session" @edit-songs="show('songs')" />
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
