<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import ErrorBanner from './components/molecules/ErrorBanner.vue'
import PaperCard from './components/molecules/PaperCard.vue'
import AppHeader from './components/organisms/AppHeader.vue'
import GameView from './components/pages/GameView.vue'
import HomeView from './components/pages/HomeView.vue'
import LobbyView from './components/pages/LobbyView.vue'
import ResultsView from './components/pages/ResultsView.vue'
import { roomFromPath, showRoomInAddressBar } from './lib/route'
import { ClientSession, HostSession, type Session } from './lib/session'
import { loadBundledSongList, restoreSongList } from './lib/songStore'

/** Room code from an invite link such as <site>/K7M2Q, used to pre-fill the join form. */
const initialCode = ref(roomFromPath(location.pathname, location.search))
const session = shallowRef<Session | null>(null)

// Keep the room in the address bar while in a room, so it can be copied as an invite link.
watch(
  () => session.value?.view.roomCode,
  (code) => showRoomInAddressBar(code || null),
)
let lastJoin: { code: string; name: string; password: string } | null = null

async function hostGame(name: string, password: string): Promise<void> {
  const host = new HostSession(name, password)
  session.value = host
  const list = restoreSongList() ?? (await loadBundledSongList())
  if (list && session.value === host) host.setSongs(list.songs, list.source)
}

function joinGame(code: string, name: string, password: string): void {
  lastJoin = { code, name, password }
  session.value = new ClientSession(code, name, password)
}

function rejoin(password = lastJoin?.password ?? ''): void {
  if (lastJoin) joinGame(lastJoin.code, lastJoin.name, password)
}

function isHostingOthers(): boolean {
  const s = session.value
  return s?.role === 'host' && s.view.status === 'open' && s.connectedPlayers > 0
}

function leave(): void {
  if (isHostingOthers() && !confirm('Leaving closes the room for every player. Leave anyway?')) return
  session.value?.leave()
  session.value = null
  initialCode.value = ''
}

// Closing or reloading the host's tab ends the game for everyone: ask first.
function onBeforeUnload(event: BeforeUnloadEvent): void {
  if (isHostingOthers()) event.preventDefault()
}
// Closing the connection on the way out lets the others know right away.
function onPageHide(): void {
  session.value?.leave()
}
onMounted(() => {
  window.addEventListener('beforeunload', onBeforeUnload)
  window.addEventListener('pagehide', onPageHide)
})
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', onBeforeUnload)
  window.removeEventListener('pagehide', onPageHide)
})
</script>

<template>
  <AppHeader
    :room-code="session?.view.state?.phase === 'lobby' ? undefined : session?.view.roomCode"
    :can-leave="session !== null"
    @leave="leave"
  />
  <main>
    <HomeView v-if="!session" :initial-code="initialCode" @host="hostGame" @join="joinGame" />
    <ErrorBanner
      v-else-if="session.view.error"
      :message="session.view.error"
      :needs-password="session.view.errorCode === 'password'"
      :can-retry="session.role === 'player'"
      @retry="rejoin"
      @leave="leave"
    />
    <PaperCard v-else-if="!session.view.state" class="connecting">
      <h1 class="title" role="status">Connecting to room {{ session.view.roomCode }}…</h1>
    </PaperCard>
    <LobbyView v-else-if="session.view.state.phase === 'lobby'" :session="session" />
    <ResultsView v-else-if="session.view.state.phase === 'ended'" :session="session" />
    <GameView v-else :session="session" />
  </main>
</template>

<style scoped>
.connecting {
  width: min(520px, 100%);
  margin: 0 auto;
}
</style>
