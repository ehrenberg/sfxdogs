<script setup lang="ts">
import { ref, useId } from 'vue'
import SfxIcon from './SfxIcon.vue'
import { useModal } from './useModal'

withDefaults(
  defineProps<{
    title: string
    closeLabel?: string
    role?: 'dialog' | 'alertdialog'
    describedBy?: string
  }>(),
  { closeLabel: 'Schließen', role: 'dialog', describedBy: '' },
)

const emit = defineEmits<{
  close: []
}>()

const open = defineModel<boolean>('open', { required: true })
const container = ref<HTMLElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const titleId = useId()

function close(): void {
  open.value = false
  emit('close')
}

const { onKeydown } = useModal({ open, container, panel, close })
</script>

<template>
  <Teleport to="body">
    <div v-if="open" ref="container" class="sfx-sheet">
      <div class="sfx-sheet__backdrop" @click="close"></div>
      <div
        ref="panel"
        class="sfx-sheet__panel"
        :role="role"
        aria-modal="true"
        :aria-labelledby="titleId"
        :aria-describedby="describedBy === '' ? undefined : describedBy"
        tabindex="-1"
        @keydown="onKeydown"
      >
        <span class="sfx-sheet__grip" aria-hidden="true"></span>
        <div class="sfx-sheet__head">
          <h2 :id="titleId" class="sfx-sheet__title">{{ title }}</h2>
          <slot name="aside" />
          <button class="sfx-sheet__close" type="button" :aria-label="closeLabel" @click="close">
            <SfxIcon name="kreuz" :size="20" />
          </button>
        </div>
        <div class="sfx-sheet__body">
          <slot />
        </div>
        <div v-if="$slots.footer" class="sfx-sheet__footer">
          <slot name="footer" />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.sfx-sheet {
  position: fixed;
  inset: 0;
  z-index: 10;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.sfx-sheet__backdrop {
  position: absolute;
  inset: 0;
  background: color-mix(in srgb, var(--leash) 55%, transparent);
  animation: sfx-sheet-fade 0.2s ease-out;
}

.sfx-sheet__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  width: 100%;
  max-height: calc(100dvh - var(--space-12));
  padding: var(--space-2) var(--space-4) calc(var(--space-6) + env(safe-area-inset-bottom, 0px));
  border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  background: var(--card);
  box-shadow: var(--shadow-sheet);
  color: var(--leash);
  outline: none;
  animation: sfx-sheet-rise 0.25s ease-out;
}

.sfx-sheet__grip {
  align-self: center;
  width: var(--touch-min);
  height: 5px;
  border-radius: var(--radius-pill);
  background: var(--line-strong);
}

.sfx-sheet__head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.sfx-sheet__title {
  flex: 1;
  font-size: 1.375rem;
  line-height: 1.15;
}

.sfx-sheet__close {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: var(--touch-min);
  height: var(--touch-min);
  border: 0;
  border-radius: var(--radius-md);
  background: var(--sun);
  color: var(--leash);
  cursor: pointer;
}

.sfx-sheet__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-3);
  min-height: 0;
  margin: 0 calc(var(--space-1) * -1);
  padding: var(--space-1);
  overflow-y: auto;
}

.sfx-sheet__footer {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

@keyframes sfx-sheet-rise {
  from {
    transform: translateY(100%);
  }
}

@keyframes sfx-sheet-fade {
  from {
    opacity: 0;
  }
}

@media (min-width: 960px) {
  .sfx-sheet {
    align-items: center;
    padding: var(--space-8);
  }

  .sfx-sheet__panel {
    max-width: 30rem;
    max-height: calc(100dvh - var(--space-12) * 2);
    padding: var(--space-6);
    border-radius: var(--radius-xl);
  }

  .sfx-sheet__grip {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sfx-sheet__backdrop,
  .sfx-sheet__panel {
    animation: none;
  }
}
</style>
