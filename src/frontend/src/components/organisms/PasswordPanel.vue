<script setup lang="ts">
import { ref } from 'vue'
import { MAX_PASSWORD_LENGTH } from '../../lib/protocol'
import type { HostSession } from '../../lib/session'
import BaseButton from '../atoms/BaseButton.vue'
import PaperCard from '../molecules/PaperCard.vue'
import TextField from '../molecules/TextField.vue'

const props = defineProps<{ host: HostSession }>()

// The host edits a draft; it only applies when submitted.
const draft = ref(props.host.password.value)
</script>

<template>
  <PaperCard tone="navy">
    <form @submit.prevent="host.setPassword(draft)">
      <TextField
        v-model="draft"
        label="Room password"
        placeholder="None"
        :maxlength="MAX_PASSWORD_LENGTH"
        autocomplete="off"
      />
      <BaseButton type="submit" tone="pink" size="small" :disabled="draft.trim() === host.password.value">
        {{ draft.trim() || !host.password.value ? 'Set password' : 'Remove password' }}
      </BaseButton>
    </form>
    <p>Only new players need it. Players already here stay in.</p>
  </PaperCard>
</template>

<style scoped>
form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
p {
  font-size: 0.85rem;
  color: var(--blush);
}
</style>
