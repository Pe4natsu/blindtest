<script setup lang="ts">
import { computed } from 'vue'
import type { Session } from '../../lib/session/session'
import GameView from './GameView.vue'
import LobbyView from './LobbyView.vue'
import ResultsView from './ResultsView.vue'
import SoloResultsView from './SoloResultsView.vue'
import SoloSetupView from './SoloSetupView.vue'

/** The screen for the current moment of a game. */
const props = defineProps<{ session: Session }>()
const emit = defineEmits<{ editSongs: [] }>()

const phase = computed(() => props.session.view.state!.phase)
</script>

<template>
  <template v-if="phase === 'lobby'">
    <SoloSetupView v-if="session.role === 'solo'" :session="session" @edit-songs="emit('editSongs')" />
    <LobbyView v-else :session="session" @edit-songs="emit('editSongs')" />
  </template>
  <template v-else-if="phase === 'ended'">
    <SoloResultsView v-if="session.role === 'solo'" :session="session" />
    <ResultsView v-else :session="session" />
  </template>
  <GameView v-else :session="session" />
</template>
