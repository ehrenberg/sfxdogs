<script setup lang="ts">
import { computed } from 'vue'
import { clampRotation } from './notes'
import type { NoteColor } from './notes'

const props = withDefaults(
  defineProps<{
    text: string
    date?: string
    color?: NoteColor
    rotation?: number
  }>(),
  { date: '', color: 'yellow', rotation: 0 },
)

const turn = computed(() => ({ '--note-rotation': `${String(clampRotation(props.rotation))}deg` }))
</script>

<template>
  <div class="milestone-note" :class="`milestone-note--${color}`" :style="turn">
    <span class="milestone-note__tape" aria-hidden="true"></span>
    <p class="milestone-note__text">{{ text }}</p>
    <p v-if="date !== ''" class="milestone-note__date">{{ date }}</p>
  </div>
</template>

<style scoped>
.milestone-note {
  position: relative;
  width: 100%;
  min-height: 8rem;
  padding: var(--space-6) var(--space-4) var(--space-4);
  background: var(--note-yellow);
  box-shadow: var(--shadow-note);
  color: var(--leash);
  transform: rotate(var(--note-rotation));
}

.milestone-note--rose {
  background: var(--note-rose);
}

.milestone-note--blue {
  background: var(--note-blue);
}

.milestone-note--green {
  background: var(--note-green);
}

.milestone-note__tape {
  position: absolute;
  top: calc(var(--space-2) * -1);
  left: 50%;
  width: 3.5rem;
  height: 1.125rem;
  margin-left: -1.75rem;
  background: color-mix(in srgb, var(--white) 65%, transparent);
  transform: rotate(-3deg);
}

.milestone-note__text {
  display: -webkit-box;
  overflow: hidden;
  font: 700 0.9375rem/1.3 var(--font-text);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

.milestone-note__date {
  margin-top: var(--space-2);
  color: var(--muted);
  font: 800 0.75rem/1.3 var(--font-text);
}
</style>
