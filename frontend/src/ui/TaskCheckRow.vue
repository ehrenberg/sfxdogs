<script setup lang="ts">
import SfxIcon from './SfxIcon.vue'

export type TaskState = 'open' | 'done' | 'missed'

withDefaults(
  defineProps<{
    title: string
    source?: string
    doneLabel?: string
    missedLabel?: string
  }>(),
  { source: '', doneLabel: 'Hat geklappt', missedLabel: 'Hat nicht geklappt' },
)

const state = defineModel<TaskState>({ default: 'open' })

function choose(next: 'done' | 'missed'): void {
  state.value = state.value === next ? 'open' : next
}
</script>

<template>
  <div class="task-check-row" role="group" :aria-label="title">
    <div class="task-check-row__text">
      <p class="task-check-row__title">{{ title }}</p>
      <p v-if="source !== ''" class="task-check-row__source">{{ source }}</p>
    </div>
    <button
      class="task-check-row__button task-check-row__button--done"
      type="button"
      :aria-label="doneLabel"
      :aria-pressed="state === 'done'"
      @click="choose('done')"
    >
      <SfxIcon name="haken" :size="20" />
    </button>
    <button
      class="task-check-row__button task-check-row__button--missed"
      type="button"
      :aria-label="missedLabel"
      :aria-pressed="state === 'missed'"
      @click="choose('missed')"
    >
      <SfxIcon name="kreuz" :size="20" />
    </button>
  </div>
</template>

<style scoped>
.task-check-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-2) var(--space-1) var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--card);
}

.task-check-row__text {
  flex: 1;
  min-width: 0;
}

.task-check-row__title {
  font-weight: 800;
  line-height: 1.25;
}

.task-check-row__source {
  overflow: hidden;
  color: var(--muted);
  font-size: 0.8125rem;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.task-check-row__button {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: var(--touch-min);
  height: var(--touch-min);
  border: 2px solid var(--line-strong);
  border-radius: var(--radius-md);
  background: var(--card);
  color: var(--leash);
  cursor: pointer;
}

.task-check-row__button--done[aria-pressed='true'] {
  border-color: var(--spark-strong);
  background: var(--spark-strong);
  color: var(--white);
}

.task-check-row__button--missed[aria-pressed='true'] {
  border-color: var(--leash);
  background: var(--calm);
}
</style>
