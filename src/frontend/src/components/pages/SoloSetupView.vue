<script setup lang="ts">
import { computed } from 'vue'
import type { SoloSession } from '../../lib/session/soloSession'
import AppIcon from '../atoms/common/AppIcon.vue'
import BaseButton from '../atoms/common/BaseButton.vue'
import ObiCard from '../molecules/common/ObiCard.vue'
import SettingsPanel from '../organisms/lobby/SettingsPanel.vue'
import SongListPanel from '../organisms/songs/SongListPanel.vue'

const props = defineProps<{ session: SoloSession }>()
const emit = defineEmits<{ editSongs: [] }>()

const state = computed(() => props.session.view.state!)
</script>

<template>
  <ObiCard tone="pink" word="SOLO MODE">
    <div class="intro">
      <h1 class="title big">Ready to play?</h1>
      <p>Songs start by themselves. The answer shows up once you find it, or when the time is up.</p>
    </div>
    <BaseButton tone="red" size="large" :disabled="!session.songs.value.length" @click="session.start()">
      <AppIcon name="play" />Start the game
    </BaseButton>
    <SongListPanel :host="session" @edit="emit('editSongs')" />
    <SettingsPanel :host="session" :settings="state.settings" />
  </ObiCard>
</template>

<style scoped>
.intro {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
</style>
