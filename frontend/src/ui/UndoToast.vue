<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'
import SfxIcon from './SfxIcon.vue'
import type { IconName } from './icons'

export type ToastTone = 'leash' | 'spark' | 'dusk'

const props = withDefaults(
  defineProps<{
    open: boolean
    message: string
    actionLabel?: string
    tone?: ToastTone
    icon?: IconName
    duration?: number
  }>(),
  { actionLabel: 'Rückgängig', tone: 'leash', icon: 'haken', duration: 0 },
)

const emit = defineEmits<{
  action: []
  dismiss: []
}>()

let timer: ReturnType<typeof setTimeout> | undefined

function stopTimer(): void {
  clearTimeout(timer)
  timer = undefined
}

watch(
  () => [props.open, props.message, props.duration] as const,
  ([isOpen, , duration]) => {
    stopTimer()
    if (isOpen && duration > 0) {
      timer = setTimeout(() => {
        emit('dismiss')
      }, duration)
    }
  },
  { immediate: true },
)

onBeforeUnmount(stopTimer)
</script>

<template>
  <div class="undo-toast" role="status" aria-live="polite">
    <div v-if="open" class="undo-toast__card" :class="`undo-toast__card--${tone}`">
      <SfxIcon :name="icon" :size="22" />
      <p class="undo-toast__message">{{ message }}</p>
      <button
        v-if="actionLabel !== ''"
        class="undo-toast__action"
        type="button"
        @click="emit('action')"
      >
        {{ actionLabel }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.undo-toast__card {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: calc(var(--touch-min) + var(--space-4));
  padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--leash);
  box-shadow: var(--shadow-float);
  color: var(--on-dark);
  animation: undo-toast-rise 0.2s ease-out;
}

.undo-toast__card--spark {
  background: var(--spark-strong);
  color: var(--white);
}

.undo-toast__card--dusk {
  background: var(--dusk);
  color: var(--white);
}

.undo-toast__message {
  flex: 1;
  font-weight: 800;
}

.undo-toast__action {
  flex: none;
  min-height: var(--touch-min);
  padding: 0 var(--space-4);
  border: 0;
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--white) 18%, transparent);
  color: inherit;
  font: 800 0.9375rem/1 var(--font-text);
  cursor: pointer;
}

.undo-toast__action:focus-visible {
  outline-color: currentColor;
}

@keyframes undo-toast-rise {
  from {
    opacity: 0;
    transform: translateY(var(--space-2));
  }
}

@media (prefers-reduced-motion: reduce) {
  .undo-toast__card {
    animation: none;
  }
}
</style>
