<script setup lang="ts">
import { useId } from 'vue'
import { noteColors } from './notes'
import type { NoteColor } from './notes'

const colorNames: Record<NoteColor, string> = {
  yellow: 'Gelb',
  rose: 'Rosa',
  blue: 'Blau',
  green: 'Grün',
}

defineProps<{
  label: string
}>()

const color = defineModel<NoteColor>({ default: 'yellow' })
const labelId = useId()
</script>

<template>
  <div class="note-color-picker" role="group" :aria-labelledby="labelId">
    <p :id="labelId" class="note-color-picker__label">{{ label }}</p>
    <div class="note-color-picker__colors">
      <button
        v-for="option in noteColors"
        :key="option"
        class="note-color-picker__color"
        :class="`note-color-picker__color--${option}`"
        type="button"
        :aria-label="`${label} ${colorNames[option]}`"
        :aria-pressed="color === option"
        @click="color = option"
      ></button>
    </div>
  </div>
</template>

<style scoped>
.note-color-picker {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.note-color-picker__label {
  font: 800 0.875rem/1.2 var(--font-text);
}

.note-color-picker__colors {
  display: flex;
  gap: var(--space-3);
}

.note-color-picker__color {
  width: var(--touch-min);
  height: var(--touch-min);
  padding: 0;
  border: 2px solid var(--line-strong);
  border-radius: var(--radius-pill);
  background: var(--note-yellow);
  cursor: pointer;
}

.note-color-picker__color--rose {
  background: var(--note-rose);
}

.note-color-picker__color--blue {
  background: var(--note-blue);
}

.note-color-picker__color--green {
  background: var(--note-green);
}

.note-color-picker__color[aria-pressed='true'] {
  border: 4px solid var(--leash);
}
</style>
