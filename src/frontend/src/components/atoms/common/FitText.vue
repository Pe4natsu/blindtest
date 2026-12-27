<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'

/** Text on one line, in a smaller font when it is too long. The slot follows it on the same line. */
const props = defineProps<{ text: string }>()

/** Smaller would be unreadable: the end of the text is cut off instead. */
const MIN_SCALE = 0.55

const box = useTemplateRef<HTMLElement>('box')
const content = useTemplateRef<HTMLElement>('content')

function fit(): void {
  const el = content.value
  if (!el) return
  el.style.fontSize = ''
  const scale = el.clientWidth / el.scrollWidth
  if (scale < 1) el.style.fontSize = `${Math.max(MIN_SCALE, Math.floor(scale * 100) / 100)}em`
}

const observer = new ResizeObserver(fit)
onMounted(() => {
  observer.observe(box.value!)
  void document.fonts.ready.then(fit)
})
onBeforeUnmount(() => observer.disconnect())
watch(() => props.text, fit, { flush: 'post' })
</script>

<template>
  <span ref="box" class="box">
    <span ref="content" class="content" :title="text">{{ text }}</span>
    <slot />
  </span>
</template>

<style scoped>
.box {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: baseline;
}
.content {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.5rem; /* the same height whatever the font size */
}
</style>
