<script setup lang="ts">
import { RouterLink } from 'vue-router'
import MilestoneNote from './MilestoneNote.vue'
import { noteColorAt, noteRotationAt } from './notes'
import type { NoteColor } from './notes'

export interface WallNote {
  id: string
  text: string
  date?: string
  color?: NoteColor
  rotation?: number
  to?: string
}

defineProps<{
  notes: readonly WallNote[]
  label: string
}>()
</script>

<template>
  <ul class="milestone-wall" :aria-label="label">
    <li v-for="(note, index) in notes" :key="note.id" class="milestone-wall__item">
      <component
        :is="note.to === undefined ? 'div' : RouterLink"
        class="milestone-wall__link"
        :to="note.to"
      >
        <MilestoneNote
          :text="note.text"
          :date="note.date ?? ''"
          :color="note.color ?? noteColorAt(index)"
          :rotation="note.rotation ?? noteRotationAt(index)"
        />
      </component>
    </li>
  </ul>
</template>

<style scoped>
.milestone-wall__link {
  display: block;
  color: inherit;
  text-decoration: none;
}

.milestone-wall {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-6) var(--space-4);
  margin: 0;
  padding: var(--space-2) var(--space-1) var(--space-1);
  list-style: none;
}

.milestone-wall__item {
  display: flex;
}

@media (min-width: 960px) {
  .milestone-wall {
    grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
    gap: var(--space-8) var(--space-6);
  }
}
</style>
