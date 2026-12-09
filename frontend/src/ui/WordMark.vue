<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    name: string
    onDark?: boolean
  }>(),
  { onDark: false },
)

const parts = computed(() => {
  const cut = props.name.lastIndexOf(' ')
  return cut === -1
    ? { lead: '', accent: props.name }
    : { lead: props.name.slice(0, cut), accent: props.name.slice(cut + 1) }
})
</script>

<template>
  <span class="word-mark" :class="{ 'word-mark--on-dark': onDark }">
    <span v-if="parts.lead !== ''" class="word-mark__lead">{{ `${parts.lead} ` }}</span>
    <span class="word-mark__accent">{{ parts.accent }}</span>
  </span>
</template>

<style scoped>
.word-mark {
  font-family: var(--font-display);
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
}

.word-mark__accent {
  color: var(--spark-strong);
}

.word-mark--on-dark .word-mark__accent {
  color: var(--spark-on-dark);
}
</style>
