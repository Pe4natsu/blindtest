<script setup lang="ts">
import { computed, useId } from 'vue'

defineOptions({ inheritAttrs: false })
defineProps<{ label: string }>()
const model = defineModel<string>({ required: true })

const id = useId()
const rows = computed(() => Math.max(2, model.value.split('\n').length))
</script>

<template>
  <div class="field">
    <label class="label" :for="id">{{ label }}</label>
    <textarea :id="id" v-model="model" class="input" :rows="rows" v-bind="$attrs" />
  </div>
</template>

<style scoped>
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.input {
  flex: 1;
  height: auto;
  padding: 10px 16px;
  font: inherit;
  font-size: 1.06rem;
  line-height: 1.5;
  color: inherit;
  resize: vertical;
}
</style>
