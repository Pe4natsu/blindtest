<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import ErrorBanner from './components/molecules/common/ErrorBanner.vue'
import PaperCard from './components/molecules/common/PaperCard.vue'
import AppHeader from './components/organisms/common/AppHeader.vue'
import HomeView from './components/pages/HomeView.vue'
import SessionView from './components/pages/SessionView.vue'
import SongEditorView from './components/pages/SongEditorView.vue'
import TutorialView from './components/pages/TutorialView.vue'
import { roomFromPath, showRoomInAddressBar } from './lib/session/route'
import { clearSavedSession, loadLastJoin, loadSolo, saveLastJoin, takeSavedHost } from './lib/session/savedSession'
import { ClientSession, HostSession, type Session } from './lib/session/session'
import { SoloSession } from './lib/session/soloSession'
import { loadBundledSongList, restoreSongList, saveSongList, type StoredSongList } from './lib/songs/songStore'

/** Room code from an invite link such as <site>/K7M2Q, used to pre-fill the join form. */
const initialCode = ref(roomFromPath(location.pathname, location.search))
const session = shallowRef<Session | null>(null)
/** The song list open in the editor, which then covers the home page, the solo setup or the host's lobby. */
const editedList = shallowRef<StoredSongList | null>(null)
const isTutorialOpen = ref(false)

// Keep the room in the address bar while in a room, so it can be copied as an invite link.
watch(
  () => session.value?.view.roomCode,
  (code) => showRoomInAddressBar(code || null),
)

async function run(local: SoloSession | HostSession): Promise<void> {
  session.value = local
  const list = restoreSongList() ?? (await loadBundledSongList())
  // The host may have loaded their own list in the meantime: keep it.
  if (list && session.value === local && local.songs.value.length === 0) local.setSongs(list.songs, list.source)
}

function hostGame(name: string, password: string): void {
  clearSavedSession()
  void run(new HostSession(name, password))
}

function playSolo(): void {
  clearSavedSession()
  void run(new SoloSession())
}

async function editSongs(): Promise<void> {
  const s = session.value
  if (s && s.role !== 'player') editedList.value = { songs: s.songs.value, source: s.songSource.value }
  else editedList.value = restoreSongList() ?? (await loadBundledSongList()) ?? { songs: [], source: '' }
}

function applySongs(list: StoredSongList): void {
  saveSongList(list)
  const s = session.value
  if (s && s.role !== 'player') s.setSongs(list.songs, list.source)
}

/** Kept in memory only, for "Try again". After a refresh the player's ticket replaces it. */
let joinPassword = ''

function joinGame(code: string, name: string, password: string, ticket = ''): void {
  const join = { code, name, ticket }
  joinPassword = password
  clearSavedSession()
  saveLastJoin(join)
  session.value = new ClientSession(join, password)
}

function rejoin(password = joinPassword): void {
  const last = loadLastJoin()
  if (last) joinGame(last.code, last.name, password, last.ticket)
}

// A refreshed page still has its room in the address bar: go straight back in.
const savedHost = takeSavedHost(initialCode.value)
if (savedHost) {
  const me = savedHost.game.players.find((p) => p.isHost)
  session.value = new HostSession(me?.name ?? '', '', savedHost)
} else if (initialCode.value && loadLastJoin()?.code === initialCode.value) {
  rejoin()
} else if (!initialCode.value) {
  const savedSolo = loadSolo()
  if (savedSolo) session.value = new SoloSession(savedSolo)
}

const leaveLabel = computed(() => {
  if (isTutorialOpen.value) return 'Back to menu'
  if (!session.value || editedList.value) return undefined
  return session.value.role === 'solo' ? 'Back to menu' : 'Leave room'
})

function isHostingOthers(): boolean {
  const s = session.value
  return s?.role === 'host' && s.view.status === 'open' && s.connectedPlayers > 0
}

function leave(): void {
  if (isTutorialOpen.value) {
    isTutorialOpen.value = false
    return
  }
  if (isHostingOthers() && !confirm('Leaving closes the room for every player. Leave anyway?')) return
  const phase = session.value?.role === 'solo' && session.value.view.state?.phase
  if ((phase === 'round' || phase === 'revealed') && !confirm('Quit this game? Your score will be lost.')) return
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
  <AppHeader :leave-label="leaveLabel" @leave="leave" />
  <p v-if="session?.view.status === 'reconnecting'" class="notice" role="status">Connection lost. Reconnecting…</p>
  <main>
    <SongEditorView v-if="editedList" :list="editedList" @apply="applySongs" @close="editedList = null" />
    <TutorialView v-else-if="isTutorialOpen" @close="isTutorialOpen = false" />
    <HomeView
      v-else-if="!session"
      :initial-code="initialCode"
      @solo="playSolo"
      @host="hostGame"
      @join="joinGame"
      @edit-songs="editSongs"
      @tutorial="isTutorialOpen = true"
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
    <SessionView v-else :session="session" @edit-songs="editSongs" />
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
