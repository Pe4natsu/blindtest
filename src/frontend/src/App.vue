<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import ErrorBanner from './components/molecules/ErrorBanner.vue'
import PaperCard from './components/molecules/PaperCard.vue'
import AppHeader from './components/organisms/AppHeader.vue'
import GameView from './components/pages/GameView.vue'
import HomeView from './components/pages/HomeView.vue'
import LobbyView from './components/pages/LobbyView.vue'
import ResultsView from './components/pages/ResultsView.vue'
import SongEditorView from './components/pages/SongEditorView.vue'
import { roomFromPath, showRoomInAddressBar } from './lib/route'
import { clearSavedSession, loadLastJoin, saveLastJoin, takeSavedHost } from './lib/savedSession'
import { ClientSession, HostSession, type Session } from './lib/session'
import { loadBundledSongList, restoreSongList, saveSongList, type StoredSongList } from './lib/songStore'

/** Room code from an invite link such as <site>/K7M2Q, used to pre-fill the join form. */
const initialCode = ref(roomFromPath(location.pathname, location.search))
const session = shallowRef<Session | null>(null)
/** The song list open in the editor, which then covers the home page or the host's lobby. */
const editedList = shallowRef<StoredSongList | null>(null)

// Keep the room in the address bar while in a room, so it can be copied as an invite link.
watch(
  () => session.value?.view.roomCode,
  (code) => showRoomInAddressBar(code || null),
)

async function hostGame(name: string, password: string): Promise<void> {
  clearSavedSession()
  const host = new HostSession(name, password)
  session.value = host
  const list = restoreSongList() ?? (await loadBundledSongList())
  if (list && session.value === host) host.setSongs(list.songs, list.source)
}

async function editSongs(): Promise<void> {
  const s = session.value
  if (s?.role === 'host') editedList.value = { songs: s.songs.value, source: s.songSource.value }
  else editedList.value = restoreSongList() ?? (await loadBundledSongList()) ?? { songs: [], source: '' }
}

function applySongs(list: StoredSongList): void {
  saveSongList(list)
  if (session.value?.role === 'host') session.value.setSongs(list.songs, list.source)
}

function joinGame(code: string, name: string, password: string, ticket = ''): void {
  const join = { code, name, password, ticket }
  clearSavedSession()
  saveLastJoin(join)
  session.value = new ClientSession(join)
}

function rejoin(password?: string): void {
  const last = loadLastJoin()
  if (last) joinGame(last.code, last.name, password ?? last.password, last.ticket)
}

// A refreshed page still has its room in the address bar: go straight back in.
const savedHost = takeSavedHost(initialCode.value)
if (savedHost) {
  const me = savedHost.game.players.find((p) => p.isHost)
  session.value = new HostSession(me?.name ?? '', savedHost.password, savedHost)
} else if (initialCode.value && loadLastJoin()?.code === initialCode.value) {
  rejoin()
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
  clearSavedSession()
}

// Closing the host's tab ends the game for everyone: ask first. (A refresh looks the same from here.)
function onBeforeUnload(event: BeforeUnloadEvent): void {
  if (isHostingOthers()) event.preventDefault()
}
// Closing the connection on the way out lets the others know right away.
function onPageHide(): void {
  const s = session.value
  if (s?.role === 'host') s.suspend()
  else s?.leave()
}
// Coming back with the browser's Back button can show the old page, whose connections are closed.
function onPageShow(event: PageTransitionEvent): void {
  if (event.persisted && session.value) location.reload()
}
onMounted(() => {
  window.addEventListener('beforeunload', onBeforeUnload)
  window.addEventListener('pagehide', onPageHide)
  window.addEventListener('pageshow', onPageShow)
})
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', onBeforeUnload)
  window.removeEventListener('pagehide', onPageHide)
  window.removeEventListener('pageshow', onPageShow)
})
</script>

<template>
  <AppHeader
    :room-code="session?.view.state?.phase === 'lobby' ? undefined : session?.view.roomCode"
    :can-leave="session !== null && !editedList"
    @leave="leave"
  />
  <p v-if="session?.view.status === 'reconnecting'" class="notice" role="status">Connection lost. Reconnecting…</p>
  <main>
    <SongEditorView v-if="editedList" :list="editedList" @apply="applySongs" @close="editedList = null" />
    <HomeView
      v-else-if="!session"
      :initial-code="initialCode"
      @host="hostGame"
      @join="joinGame"
      @edit-songs="editSongs"
    />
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
    <LobbyView v-else-if="session.view.state.phase === 'lobby'" :session="session" @edit-songs="editSongs" />
    <ResultsView v-else-if="session.view.state.phase === 'ended'" :session="session" />
    <GameView v-else :session="session" />
  </main>
</template>

<style scoped>
.notice {
  position: sticky;
  top: 10px;
  z-index: 3;
  align-self: center;
  padding: 8px 14px;
  font-weight: 700;
  background: var(--pink);
  border: var(--outline);
  box-shadow: 4px 4px 0 var(--ink);
}
.connecting {
  width: min(520px, 100%);
  margin: 0 auto;
}
</style>
