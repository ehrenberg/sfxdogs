<script setup lang="ts">
import { ref, watch } from 'vue'

export type CounterVariant = 'done' | 'avoided' | 'escalated'

const props = defineProps<{
  label: string
  variant: CounterVariant
}>()

const emit = defineEmits<{
  increment: []
}>()

const count = defineModel<number>({ required: true })
const announcement = ref('')

watch(count, (value) => {
  announcement.value = `${props.label}: ${String(value)}`
})

function increment(): void {
  count.value += 1
  emit('increment')
}
</script>

<template>
  <div class="counter-button">
    <button
      class="counter-button__button"
      :class="`counter-button__button--${variant}`"
      type="button"
      @click="increment"
    >
      <span class="counter-button__count">{{ count }}</span>
      <span class="counter-button__label">{{ label }}</span>
    </button>
    <span class="visually-hidden" role="status" aria-live="polite">{{ announcement }}</span>
  </div>
</template>

<style scoped>
.counter-button {
  position: relative;
  display: flex;
  min-width: 0;
}

.counter-button__button {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  min-width: 0;
  min-height: 5rem;
  padding: var(--space-2) var(--space-1);
  border: 0;
  border-radius: var(--radius-lg);
  cursor: pointer;
}

.counter-button__button--done {
  background: var(--spark-strong);
  color: var(--white);
}

.counter-button__button--avoided {
  background: var(--dusk);
  color: var(--white);
}

.counter-button__button--escalated {
  background: var(--calm);
  color: var(--leash);
}

.counter-button__count {
  font: 800 2.375rem/1 var(--font-display);
}

.counter-button__label {
  font: 800 0.875rem/1 var(--font-text);
}
</style>
