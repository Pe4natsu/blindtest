<script setup lang="ts">
import { ref } from 'vue'
import { MAX_NAME_LENGTH, MAX_PASSWORD_LENGTH } from '../../../lib/session/protocol'
import BaseButton from '../../atoms/common/BaseButton.vue'
import PaperCard from '../common/PaperCard.vue'
import TextField from '../common/TextField.vue'

const emit = defineEmits<{ submit: [password: string] }>()
const name = defineModel<string>('name', { required: true })
const password = ref('')

function handleSubmit(): void {
  if (name.value.trim()) emit('submit', password.value)
}
</script>

<template>
  <PaperCard tone="navy">
    <h2 class="title">Host a game</h2>
    <form @submit.prevent="handleSubmit">
      <TextField
        v-model="name"
        label="Your name"
        placeholder="Pick a name first"
        :maxlength="MAX_NAME_LENGTH"
        autocomplete="nickname"
      />
      <TextField
        v-model="password"
        label="Room password (optional)"
        :maxlength="MAX_PASSWORD_LENGTH"
        autocomplete="off"
      />
      <p>Your browser runs the game. Keep this tab open while playing.</p>
      <BaseButton type="submit" tone="pink" size="large" :disabled="!name.trim()">Create a room</BaseButton>
    </form>
  </PaperCard>
</template>

<style scoped>
form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
p {
  color: var(--blush);
}
</style>
