<script setup lang="ts">
import { ref, watch } from 'vue'
import { MAX_NAME_LENGTH, MAX_PASSWORD_LENGTH } from '../../../lib/session/protocol'
import { normalizeRoomCode } from '../../../lib/session/session'
import BaseButton from '../../atoms/common/BaseButton.vue'
import PaperCard from '../common/PaperCard.vue'
import TextField from '../common/TextField.vue'

const props = defineProps<{ initialCode: string }>()
const emit = defineEmits<{ submit: [code: string, password: string] }>()
const name = defineModel<string>('name', { required: true })
const code = ref(normalizeRoomCode(props.initialCode))
const password = ref('')

watch(code, (value) => (code.value = normalizeRoomCode(value)))

function handleSubmit(): void {
  if (name.value.trim() && code.value) emit('submit', code.value, password.value)
}
</script>

<template>
  <PaperCard>
    <h2 class="title">Join a game</h2>
    <form @submit.prevent="handleSubmit">
      <TextField
        v-model="name"
        label="Your name"
        placeholder="Pick a name first"
        :maxlength="MAX_NAME_LENGTH"
        autocomplete="nickname"
      />
      <div class="fields">
        <TextField v-model="code" class="code" label="Room code" placeholder="K7Q2M" maxlength="8" autocomplete="off" />
        <TextField
          v-model="password"
          label="Password (if any)"
          type="password"
          :maxlength="MAX_PASSWORD_LENGTH"
          autocomplete="off"
        />
      </div>
      <BaseButton type="submit" tone="pink" size="large" :disabled="!name.trim() || !code">Join</BaseButton>
    </form>
  </PaperCard>
</template>

<style scoped>
form {
  display: flex;
  flex-direction: column;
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
</style>
