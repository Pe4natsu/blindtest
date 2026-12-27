<script setup lang="ts">
import { nextTick, ref, useTemplateRef, watch } from 'vue'
import BackButton from '../atoms/common/BackButton.vue'
import HostForm from '../molecules/home/HostForm.vue'
import JoinForm from '../molecules/home/JoinForm.vue'
import MenuButton from '../molecules/home/MenuButton.vue'
import HomeCover from '../organisms/home/HomeCover.vue'

type Step = 'menu' | 'multiplayer' | 'host' | 'join'

const props = defineProps<{ initialCode: string }>()
const emit = defineEmits<{
  solo: []
  host: [name: string, password: string]
  join: [code: string, name: string, password: string]
  editSongs: []
  tutorial: []
}>()

// An invite link goes straight to the join form.
const step = ref<Step>(props.initialCode ? 'join' : 'menu')
const name = ref(localStorage.getItem('blindtest.name') ?? '')
const panel = useTemplateRef<HTMLElement>('panel')

watch(name, (value) => localStorage.setItem('blindtest.name', value))
// The button that was just used is gone: move on to the first field or button of the new step.
watch(step, async () => {
  await nextTick()
  panel.value?.querySelector<HTMLElement>('input, button')?.focus()
})
</script>

<template>
  <div class="home">
    <HomeCover class="art" />
    <div ref="panel" class="panel" :class="{ menu: step === 'menu' }">
      <template v-if="step === 'menu'">
        <MenuButton icon="solo" title="Solo mode" hint="Play on your own" tone="pink" @click="emit('solo')" />
        <MenuButton icon="group" title="Multiplayer" hint="Play with friends" tone="navy" @click="step = 'multiplayer'" />
        <MenuButton icon="edit" title="Song editor" hint="Choose songs and answers" tone="paper" @click="emit('editSongs')" />
        <MenuButton icon="help" title="How to play" hint="Learn the game in a minute" tone="pink" @click="emit('tutorial')" />
      </template>
      <template v-else-if="step === 'multiplayer'">
        <MenuButton icon="note" title="Host a game" hint="Create a room and invite friends" tone="navy" @click="step = 'host'" />
        <MenuButton icon="next" title="Join a game" hint="Enter a friend's room code" tone="pink" @click="step = 'join'" />
      </template>
      <HostForm v-else-if="step === 'host'" v-model:name="name" @submit="(password) => emit('host', name.trim(), password)" />
      <JoinForm
        v-else
        v-model:name="name"
        :initial-code="initialCode"
        @submit="(code, password) => emit('join', code, name.trim(), password)"
      />
      <BackButton v-if="step !== 'menu'" class="back" @click="step = step === 'multiplayer' ? 'menu' : 'multiplayer'" />
    </div>
  </div>
</template>

<style scoped>
.home {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 32px;
}
.panel {
  display: flex;
  flex-direction: column;
  gap: 22px;
  min-width: 0;
}
.back {
  align-self: flex-start;
}

@media (max-width: 640px), (max-height: 600px) {
  .home {
    gap: 20px;
  }
  .panel {
    gap: 14px;
  }
}
/* The cover goes above the menu, or shrinks to the version below it when both would not fit. */
@media (max-width: 640px) {
  .home {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 640px) and (max-height: 600px) {
  .art {
    order: 1;
  }
  .panel {
    gap: 8px;
  }
}
/* Phone held sideways. */
@media (min-width: 520px) and (max-height: 380px) {
  .home {
    grid-template-columns: minmax(0, 1fr);
  }
  .art {
    order: 1;
  }
  .menu {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
