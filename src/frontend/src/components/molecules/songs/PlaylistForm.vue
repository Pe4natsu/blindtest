<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue'
import BaseButton from '../../atoms/common/BaseButton.vue'
import TextField from '../common/TextField.vue'

defineProps<{ isLoading: boolean }>()
const emit = defineEmits<{ submit: [url: string] }>()

const url = ref('')
const field = useTemplateRef<InstanceType<typeof TextField>>('field')
onMounted(() => field.value?.focus())
</script>

<template>
  <form class="playlist" @submit.prevent="emit('submit', url.trim())">
    <TextField
      ref="field"
      v-model="url"
      label="YouTube playlist link"
      type="url"
      placeholder="https://www.youtube.com/playlist?list=…"
      autocomplete="off"
    />
    <BaseButton type="submit" :disabled="isLoading || !url.trim()">List videos</BaseButton>
  </form>
</template>

<style scoped>
.playlist {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 10px;
}
</style>
