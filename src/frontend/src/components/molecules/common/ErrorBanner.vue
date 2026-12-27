<script setup lang="ts">
import { ref } from 'vue'
import { MAX_PASSWORD_LENGTH } from '../../../lib/session/protocol'
import BackButton from '../../atoms/common/BackButton.vue'
import BaseButton from '../../atoms/common/BaseButton.vue'
import PaperCard from './PaperCard.vue'
import TextField from './TextField.vue'

defineProps<{ message: string; needsPassword: boolean; canRetry: boolean }>()
const emit = defineEmits<{ retry: [password?: string]; leave: [] }>()

const password = ref('')
</script>

<template>
  <PaperCard class="banner">
    <h1 class="title" role="alert">{{ message }}</h1>
    <form v-if="needsPassword" class="form" @submit.prevent="emit('retry', password)">
      <TextField
        v-model="password"
        label="Room password"
        type="password"
        :maxlength="MAX_PASSWORD_LENGTH"
        autocomplete="off"
        autofocus
      />
      <div class="row">
        <BaseButton type="submit" tone="pink" :disabled="!password.trim()">Join</BaseButton>
        <BackButton @click="emit('leave')">Back to menu</BackButton>
      </div>
    </form>
    <div v-else class="row">
      <BaseButton v-if="canRetry" tone="pink" @click="emit('retry')">Try again</BaseButton>
      <BackButton @click="emit('leave')">Back to menu</BackButton>
    </div>
  </PaperCard>
</template>

<style scoped>
.banner {
  width: min(520px, 100%);
  margin: 0 auto;
}
.form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
</style>
