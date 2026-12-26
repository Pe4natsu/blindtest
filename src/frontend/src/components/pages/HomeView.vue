<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { MAX_NAME_LENGTH, MAX_PASSWORD_LENGTH } from '../../lib/protocol'
import { normalizeRoomCode } from '../../lib/session'
import BaseButton from '../atoms/BaseButton.vue'
import PaperCard from '../molecules/PaperCard.vue'
import TextField from '../molecules/TextField.vue'
import HomeCover from '../organisms/HomeCover.vue'

const props = defineProps<{ initialCode: string }>()
const emit = defineEmits<{
  host: [name: string, password: string]
  join: [code: string, name: string, password: string]
  editSongs: []
}>()

const name = ref(localStorage.getItem('blindtest.name') ?? '')
const code = ref(normalizeRoomCode(props.initialCode))
const joinPassword = ref('')
const hostPassword = ref('')
const hasName = computed(() => name.value.trim().length > 0)

watch(name, (value) => localStorage.setItem('blindtest.name', value))
watch(code, (value) => (code.value = normalizeRoomCode(value)))

function handleJoin(): void {
  if (hasName.value && code.value) emit('join', code.value, name.value.trim(), joinPassword.value)
}

function handleHost(): void {
  if (hasName.value) emit('host', name.value.trim(), hostPassword.value)
}
</script>

<template>
  <div class="home">
    <HomeCover />
    <div class="forms">
      <PaperCard>
        <TextField
          v-model="name"
          label="Your name"
          placeholder="Pick a name first"
          :maxlength="MAX_NAME_LENGTH"
          autocomplete="nickname"
          autofocus
        />
      </PaperCard>

      <PaperCard>
        <h2 class="title">Join a room</h2>
        <form @submit.prevent="handleJoin">
          <div class="fields">
            <TextField v-model="code" class="code" label="Room code" placeholder="K7Q2M" maxlength="8" autocomplete="off" />
            <TextField
              v-model="joinPassword"
              label="Password (if any)"
              type="password"
              :maxlength="MAX_PASSWORD_LENGTH"
              autocomplete="off"
            />
          </div>
          <BaseButton type="submit" tone="pink" size="large" :disabled="!hasName || !code">Join</BaseButton>
        </form>
      </PaperCard>

      <PaperCard tone="navy">
        <h2 class="title">Host a game</h2>
        <p>Your browser runs the game. Keep this tab open while playing.</p>
        <form @submit.prevent="handleHost">
          <TextField
            v-model="hostPassword"
            label="Room password (optional)"
            :maxlength="MAX_PASSWORD_LENGTH"
            autocomplete="off"
          />
          <BaseButton type="submit" size="large" :disabled="!hasName">Create a room</BaseButton>
        </form>
      </PaperCard>

      <PaperCard>
        <h2 class="title">Prepare your songs</h2>
        <p class="hint">Add songs, fix links and accepted answers, then save the list as a .json file.</p>
        <div class="row"><BaseButton @click="emit('editSongs')">Edit the song list</BaseButton></div>
      </PaperCard>
    </div>
  </div>
</template>

<style scoped>
.home {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(400px, 100%), 1fr));
  align-items: start;
  gap: 32px;
}
.forms,
form {
  display: flex;
  flex-direction: column;
  gap: 22px;
  min-width: 0;
}
form {
  gap: 14px;
}
.fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(180px, 100%), 1fr));
  gap: 12px;
}
:deep(.code) {
  font-family: var(--font-mono);
  font-size: 1.3rem;
  letter-spacing: 0.25em;
  text-transform: uppercase;
}
p {
  color: var(--blush);
}
.hint {
  color: var(--ink);
}
</style>
