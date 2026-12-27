<script setup lang="ts">
import { useTemplateRef } from 'vue'
import BaseButton from '../../atoms/common/BaseButton.vue'

defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ pick: [file: File] }>()
const input = useTemplateRef<HTMLInputElement>('input')

function handleChange(event: Event): void {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  target.value = '' // so that picking the same file again works
  if (file) emit('pick', file)
}
</script>

<template>
  <BaseButton size="small" v-bind="$attrs" @click="input?.click()"><slot /></BaseButton>
  <input ref="input" type="file" accept=".json,application/json" hidden @change="handleChange" />
</template>
