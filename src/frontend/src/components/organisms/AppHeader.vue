<script setup lang="ts">
defineProps<{ roomCode?: string; canLeave: boolean }>()
const emit = defineEmits<{ leave: [] }>()
</script>

<template>
  <header class="header">
    <span class="brand">Blindtest</span>
    <span v-if="roomCode" class="room"><span class="prefix">Room </span>{{ roomCode }}</span>
    <button v-if="canLeave" type="button" class="leave" @click="emit('leave')">Leave room</button>
  </header>
</template>

<style scoped>
.header {
  --focus: var(--cream);

  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.brand {
  padding: 9px 14px;
  font-family: var(--font-display);
  font-size: 1.6rem;
  line-height: 1;
  text-transform: uppercase;
  background: var(--ink);
  color: var(--cream);
}
.room {
  padding: 4px 10px;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  text-transform: uppercase;
  white-space: nowrap;
  background: var(--pink);
  border: var(--outline);
}
.leave {
  margin-left: auto;
  min-height: 44px;
  padding: 0 14px;
  font-weight: 700;
  text-decoration: underline;
  background: var(--ink);
  color: var(--pink);
  border: 0;
  cursor: pointer;
}
.leave:hover {
  color: var(--cream);
}

@media (max-width: 640px) {
  .header {
    gap: 8px;
  }
  .brand {
    padding: 9px 10px;
    font-size: 1rem;
  }
  .room {
    padding: 4px 6px;
    font-size: 0.75rem;
  }
  .leave {
    padding: 0 10px;
    font-size: 0.85rem;
  }
}
@media (max-width: 400px) {
  .prefix {
    display: none;
  }
}
</style>
