<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import GameView from './components/GameView.vue'
import HomeView from './components/HomeView.vue'
import LobbyView from './components/LobbyView.vue'
import { MAX_PASSWORD_LENGTH } from './lib/protocol'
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
/** Typed in the banner when the host asks for a (better) password. */
const retryPassword = ref('')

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
  retryPassword.value = ''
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
  <main class="content">
    <HomeView v-if="!session" :initial-code="initialCode" @host="hostGame" @join="joinGame" />
    <template v-else>
      <header class="topnav">
        <span class="brand">Blind Test</span>
        <button class="link-button" @click="leave">Leave</button>
      </header>
      <div v-if="session.view.error" class="banner">
        <p>{{ session.view.error }}</p>
        <form v-if="session.view.errorCode === 'password'" class="banner-actions" @submit.prevent="rejoin(retryPassword)">
          <input
            v-model="retryPassword"
            class="text-input"
            type="password"
            placeholder="Room password"
            :maxlength="MAX_PASSWORD_LENGTH"
            autocomplete="off"
            autofocus
          />
          <button class="button" type="submit" :disabled="!retryPassword.trim()">Join</button>
          <button class="button" type="button" @click="leave">Back to home</button>
        </form>
        <div v-else class="banner-actions">
          <button v-if="session.role === 'player'" class="button" @click="rejoin()">Try again</button>
          <button class="button" @click="leave">Back to home</button>
        </div>
      </div>
      <p v-else-if="!session.view.state" class="connecting">Connecting to room {{ session.view.roomCode }}…</p>
      <LobbyView v-else-if="session.view.state.phase === 'lobby'" :session="session" />
      <GameView v-else :session="session" />
    </template>
  </main>
</template>
