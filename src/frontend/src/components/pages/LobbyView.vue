<script setup lang="ts">
import { computed } from 'vue'
import type { Session } from '../../lib/session'
import AppIcon from '../atoms/AppIcon.vue'
import BaseButton from '../atoms/BaseButton.vue'
import ObiCard from '../molecules/ObiCard.vue'
import PasswordPanel from '../organisms/PasswordPanel.vue'
import RoomPanel from '../organisms/RoomPanel.vue'
import SettingsPanel from '../organisms/SettingsPanel.vue'
import SongListPanel from '../organisms/SongListPanel.vue'
import TrackList from '../organisms/TrackList.vue'

const props = defineProps<{ session: Session }>()
const emit = defineEmits<{ editSongs: [] }>()

const view = computed(() => props.session.view)
const state = computed(() => props.session.view.state!)
const host = computed(() => (props.session.role === 'host' ? props.session : null))
</script>

<template>
  <div class="layout">
    <ObiCard tone="pink" word="BLINDTEST">
      <template #band><span class="label">Lobby</span></template>
      <RoomPanel :room-code="view.roomCode" :is-locked="state.locked" />
      <template v-if="host">
        <SongListPanel :host="host" @edit="emit('editSongs')" />
        <SettingsPanel :host="host" :settings="state.settings" />
        <BaseButton tone="red" size="large" :disabled="!host.songs.value.length" @click="host.start()">
          <AppIcon name="play" />Start the game
        </BaseButton>
      </template>
      <p v-else class="divided">Waiting for the host to start the game…</p>
    </ObiCard>
    <aside>
      <TrackList :players="state.players" :my-id="view.myId" />
      <PasswordPanel v-if="host" :host="host" />
    </aside>
  </div>
</template>
