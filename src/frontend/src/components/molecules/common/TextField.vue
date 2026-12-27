<script setup lang="ts">
import { useId, useTemplateRef } from 'vue'

defineOptions({ inheritAttrs: false })
defineProps<{ label: string }>()
const model = defineModel<string>({ required: true })

const id = useId()
const input = useTemplateRef<HTMLInputElement>('input')
defineExpose({ select: () => input.value?.select(), focus: () => input.value?.focus() })
</script>

<template>
  <div class="field">
    <label class="label" :for="id">{{ label }}</label>
    <input :id="id" ref="input" v-model="model" class="input" type="text" v-bind="$attrs" />
  </div>
</template>

<style scoped>
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
</style>
