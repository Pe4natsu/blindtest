<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { roomUrl } from '../../../lib/session/route'
import AppIcon from '../../atoms/common/AppIcon.vue'
import BaseButton from '../../atoms/common/BaseButton.vue'
import TextField from '../../molecules/common/TextField.vue'

const props = defineProps<{ roomCode: string; isLocked: boolean }>()

const inviteLink = computed(() => roomUrl(props.roomCode))
const isCopied = ref(false)
const linkField = useTemplateRef<InstanceType<typeof TextField>>('link')

async function handleCopy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(inviteLink.value)
    isCopied.value = true
    setTimeout(() => (isCopied.value = false), 2000)
  } catch {
    // Clipboard API is unavailable on plain http: let the user copy by hand.
    linkField.value?.select()
  }
}
</script>

<template>
  <h1 v-if="!roomCode" class="title big">Opening the room…</h1>
  <template v-else>
    <div class="top">
      <div>
        <span class="label">Room code</span>
        <h1 class="code">{{ roomCode }}</h1>
      </div>
      <span class="access" :class="{ locked: isLocked }">
        <AppIcon v-if="isLocked" name="lock" />{{ isLocked ? 'Password protected' : 'Anyone with the code can join' }}
      </span>
    </div>
    <div class="invite">
      <TextField ref="link" label="Invite link" :model-value="inviteLink" readonly @focus="linkField?.select()" />
      <BaseButton @click="handleCopy">{{ isCopied ? 'Copied!' : 'Copy link' }}</BaseButton>
    </div>
  </template>
</template>

<style scoped>
.top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 14px 20px;
}
.code {
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(2.5rem, 9vw, 4rem);
  line-height: 1.1;
  letter-spacing: 0.06em;
  color: var(--navy);
}
.access {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  font-size: 0.9rem;
  font-weight: 700;
  border: var(--outline);
}
.locked {
  background: var(--navy);
  color: var(--cream);
}
.invite {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 10px;
}
.invite :deep(.input) {
  font-family: var(--font-mono);
  font-size: 1rem; /* smaller makes iPhones zoom in on focus */
}

@media (max-width: 640px) {
  .invite {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
