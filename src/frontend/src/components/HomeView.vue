<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { MAX_NAME_LENGTH, MAX_PASSWORD_LENGTH } from '../lib/protocol'
import { normalizeRoomCode } from '../lib/session'

const props = defineProps<{ initialCode: string }>()
const emit = defineEmits<{
  host: [name: string, password: string]
  join: [code: string, name: string, password: string]
}>()

const name = ref(localStorage.getItem('blindtest.name') ?? '')
const code = ref(normalizeRoomCode(props.initialCode))
const joinPassword = ref('')
const hostPassword = ref('')
const hasName = computed(() => name.value.trim().length > 0)

watch(name, (value) => localStorage.setItem('blindtest.name', value))
watch(code, (value) => (code.value = normalizeRoomCode(value)))

function join(): void {
  if (hasName.value && code.value) emit('join', code.value, name.value.trim(), joinPassword.value)
}
</script>

<template>
  <section class="home">
    <h1>Blind Test</h1>
    <input
      v-model="name"
      class="text-input"
      type="text"
      placeholder="Enter your username"
      :maxlength="MAX_NAME_LENGTH"
      autocomplete="nickname"
      autofocus
    />
    <div class="cards">
      <form class="card" @submit.prevent="join">
        <h2>Join a game</h2>
        <input v-model="code" class="text-input code" type="text" placeholder="Room code" maxlength="8" />
        <input
          v-model="joinPassword"
          class="text-input"
          type="password"
          placeholder="Password (if the room has one)"
          :maxlength="MAX_PASSWORD_LENGTH"
          autocomplete="off"
        />
        <button class="button" type="submit" :disabled="!hasName || !code">Join</button>
      </form>
      <div class="card">
        <h2>Host a game</h2>
        <p>Your browser runs the game. Keep this tab open while playing.</p>
        <input
          v-model="hostPassword"
          class="text-input"
          type="text"
          placeholder="Password (optional)"
          :maxlength="MAX_PASSWORD_LENGTH"
          autocomplete="off"
        />
        <button class="host-button" :disabled="!hasName" @click="emit('host', name.trim(), hostPassword)">
          Create a room
        </button>
      </div>
    </div>
    <p v-if="!hasName" class="hint">Pick a username first.</p>
  </section>
</template>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}
h1 {
  color: white;
  font-size: 3rem;
  margin: 1rem 0 0;
}
.cards {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1rem;
}
.card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  width: 280px;
  background: rgb(40, 50, 73);
  color: white;
  padding: 1.25rem;
  border-radius: 10px;
}
.card h2 {
  margin: 0;
}
.card p {
  margin: 0;
  text-align: center;
  font-size: 0.9rem;
  opacity: 0.85;
}
.card .text-input {
  width: 100%;
}
.code {
  text-transform: uppercase;
  letter-spacing: 0.2em;
  text-align: center;
}
.hint {
  color: #ddd;
}
</style>
