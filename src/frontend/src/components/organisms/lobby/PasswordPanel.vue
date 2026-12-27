<script setup lang="ts">
import { computed, ref } from 'vue'
import { MAX_PASSWORD_LENGTH } from '../../../lib/session/protocol'
import type { HostSession } from '../../../lib/session/session'
import BaseButton from '../../atoms/common/BaseButton.vue'
import PaperCard from '../../molecules/common/PaperCard.vue'
import TextField from '../../molecules/common/TextField.vue'

const props = defineProps<{ host: HostSession }>()

// The host edits a draft; it only applies when submitted.
const draft = ref(props.host.password.value ?? '')

const hint = computed(() => {
  if (props.host.password.value !== null) return 'Only new players need it. Players already here stay in.'
  return props.host.passwordHash.value
    ? "Your password still works, it just can't be shown after a refresh."
    : 'The refresh lost your password: set it again to let new players in.'
})
</script>

<template>
  <PaperCard tone="navy">
    <form @submit.prevent="host.setPassword(draft)">
      <TextField
        v-model="draft"
        label="Room password"
        :placeholder="host.password.value === null ? 'Hidden' : 'None'"
        :maxlength="MAX_PASSWORD_LENGTH"
        autocomplete="off"
      />
      <BaseButton type="submit" tone="pink" size="small" :disabled="draft.trim() === host.password.value">
        {{ draft.trim() || host.password.value === '' ? 'Set password' : 'Remove password' }}
      </BaseButton>
    </form>
    <p>{{ hint }}</p>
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
