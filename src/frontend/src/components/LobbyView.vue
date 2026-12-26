<script setup lang="ts">
import { computed, ref } from 'vue'
import { MAX_PASSWORD_LENGTH, SETTING_LIMITS, type Settings } from '../lib/protocol'
import { roomUrl } from '../lib/route'
import type { Session } from '../lib/session'
import { loadBundledSongList, saveSongList } from '../lib/songStore'
import { countTitles, loadSongListFromFile, loadSongListFromUrl, type Song } from '../lib/songs'
import PlayerList from './PlayerList.vue'

const props = defineProps<{ session: Session }>()

const view = computed(() => props.session.view)
const state = computed(() => props.session.view.state!)
const host = computed(() => (props.session.role === 'host' ? props.session : null))

const inviteLink = computed(() => roomUrl(view.value.roomCode))
const copied = ref(false)
// The host edits a draft; it only applies when submitted.
const passwordDraft = ref(host.value?.password.value ?? '')
const linkInput = ref<HTMLInputElement>()

async function copyLink(): Promise<void> {
  try {
    await navigator.clipboard.writeText(inviteLink.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    // Clipboard API is unavailable on plain http: let the user copy by hand.
    linkInput.value?.select()
  }
}

// ---- Song list (host only) ----
const songUrl = ref(localStorage.getItem('blindtest.songUrl') ?? '')
const songError = ref<string | null>(null)
const loading = ref(false)

const songs = computed<Song[]>(() => host.value?.songs.value ?? [])
const titleCount = computed(() => countTitles(songs.value))
const available = computed(() => (state.value.settings.onePerTitle ? titleCount.value : songs.value.length))

async function useSongs(load: () => Promise<{ songs: Song[]; source: string } | null>): Promise<void> {
  if (!host.value) return
  songError.value = null
  loading.value = true
  try {
    const list = await load()
    if (!list) throw new Error('No songs.json is bundled with this site.')
    if (list.songs.length === 0) throw new Error('This song list is empty.')
    host.value.setSongs(list.songs, list.source)
    saveSongList(list)
  } catch (err) {
    songError.value = (err as Error).message
  } finally {
    loading.value = false
  }
}

function onFile(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (file) void useSongs(async () => ({ songs: await loadSongListFromFile(file), source: file.name }))
}

function onUrl(): void {
  const url = songUrl.value.trim()
  if (!url) return
  localStorage.setItem('blindtest.songUrl', url)
  void useSongs(async () => ({ songs: await loadSongListFromUrl(url), source: url }))
}

// ---- Settings (host only) ----
type NumericSetting = keyof typeof SETTING_LIMITS
const numericSettings: { key: NumericSetting; label: string; unit?: string }[] = [
  { key: 'rounds', label: 'Songs per game' },
  { key: 'snippetSeconds', label: 'Snippet length', unit: 's' },
  { key: 'guessSeconds', label: 'Time to guess', unit: 's' },
  { key: 'maxRandomStart', label: 'Random start up to', unit: 's' },
  { key: 'maxTypos', label: 'Typos allowed (long titles)' },
]

function setSetting(patch: Partial<Settings>): void {
  host.value?.updateSettings(patch)
}
</script>

<template>
  <section class="lobby">
    <div class="panel room">
      <template v-if="view.roomCode">
        <span class="label">Room code</span>
        <span class="code">{{ view.roomCode }}</span>
        <div class="invite">
          <input ref="linkInput" class="text-input" :value="inviteLink" readonly @focus="linkInput?.select()" />
          <button class="button" @click="copyLink">{{ copied ? 'Copied!' : 'Copy invite link' }}</button>
        </div>
      </template>
      <span v-else class="label">Opening the room…</span>
      <span class="label">{{ state.locked ? '🔒 Password protected' : 'Anyone with the code can join' }}</span>
      <form v-if="host" class="row" @submit.prevent="host.setPassword(passwordDraft)">
        <input
          v-model="passwordDraft"
          class="text-input"
          type="text"
          placeholder="Room password (optional)"
          :maxlength="MAX_PASSWORD_LENGTH"
          autocomplete="off"
          aria-label="Room password"
        />
        <button class="button" type="submit" :disabled="passwordDraft.trim() === host.password.value">
          {{ passwordDraft.trim() ? 'Set password' : 'Remove password' }}
        </button>
      </form>
    </div>

    <PlayerList :players="state.players" :my-id="view.myId" />

    <template v-if="host">
      <div class="panel">
        <h2>Songs</h2>
        <p v-if="songs.length">
          <strong>{{ songs.length }}</strong> songs, <strong>{{ titleCount }}</strong> titles
          <span class="source">({{ host.songSource.value }})</span>
        </p>
        <p v-else>No song list loaded yet.</p>
        <div class="row">
          <label class="button file-button">
            Load a JSON file
            <input type="file" accept=".json,application/json" hidden @change="onFile" />
          </label>
          <button class="button" :disabled="loading" @click="useSongs(loadBundledSongList)">Use bundled list</button>
        </div>
        <form class="row" @submit.prevent="onUrl">
          <input v-model="songUrl" class="text-input wide" type="url" placeholder="https://…/songs.json" />
          <button class="button" type="submit" :disabled="loading || !songUrl.trim()">Load URL</button>
        </form>
        <p v-if="songError" class="error">{{ songError }}</p>
      </div>

      <div class="panel">
        <h2>Settings</h2>
        <div class="settings">
          <label v-for="s in numericSettings" :key="s.key">
            <span>{{ s.label }}</span>
            <span>
              <input
                type="number"
                :min="SETTING_LIMITS[s.key][0]"
                :max="SETTING_LIMITS[s.key][1]"
                :value="state.settings[s.key]"
                @change="setSetting({ [s.key]: Number(($event.target as HTMLInputElement).value) })"
              />
              {{ s.unit }}
            </span>
          </label>
          <label>
            <span>One song per title</span>
            <input
              type="checkbox"
              :checked="state.settings.onePerTitle"
              @change="setSetting({ onePerTitle: ($event.target as HTMLInputElement).checked })"
            />
          </label>
        </div>
        <p v-if="songs.length && state.settings.rounds > available" class="note">
          Only {{ available }} songs available: the game will have {{ available }} rounds.
        </p>
      </div>

      <button class="host-button" :disabled="!songs.length" @click="host.start()">Start the game</button>
    </template>
    <p v-else class="waiting">Waiting for the host to start the game…</p>
  </section>
</template>

<style scoped>
.lobby {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}
.panel {
  width: min(640px, 100%);
  box-sizing: border-box;
  background: rgb(40, 50, 73);
  color: white;
  padding: 1.25rem;
  border-radius: 10px;
}
.panel h2 {
  margin: 0 0 0.75rem;
}
.room {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}
.label {
  opacity: 0.8;
}
.code {
  font-size: 3rem;
  font-weight: bold;
  letter-spacing: 0.3em;
}
.invite,
.row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  margin-top: 0.5rem;
}
.invite .text-input,
.wide {
  flex: 1;
  min-width: 200px;
}
.file-button {
  display: inline-flex;
  align-items: center;
}
.source {
  opacity: 0.7;
  word-break: break-all;
}
.settings {
  display: grid;
  gap: 0.5rem;
}
.settings label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}
.settings input[type='number'] {
  width: 5rem;
  padding: 0.3rem;
  font-size: 1rem;
}
.error {
  color: #ffb4b4;
}
.note {
  opacity: 0.8;
  font-size: 0.9rem;
}
.waiting {
  color: white;
}
</style>
