<script setup lang="ts">
import { computed, useId } from 'vue'
import FieldFrame from './FieldFrame.vue'
import SfxIcon from './SfxIcon.vue'
import { describedBy } from './field'

const props = withDefaults(
  defineProps<{
    label: string
    decreaseLabel: string
    increaseLabel: string
    unit?: string
    hint?: string
    error?: string
    min?: number
    max?: number
    step?: number
    id?: string
  }>(),
  { unit: '', hint: '', error: '', min: 0, max: 999, step: 1, id: '' },
)

const amount = defineModel<number | null>({ default: null })
const generatedId = useId()
const fieldId = computed(() => (props.id === '' ? generatedId : props.id))
const shown = computed(() => (amount.value === null ? '' : String(amount.value)))

function clamp(value: number): number {
  return Math.min(props.max, Math.max(props.min, value))
}

function onInput(event: Event): void {
  const input = event.target as HTMLInputElement
  const digits = input.value.replace(/\D/g, '')
  amount.value = digits === '' ? null : clamp(Number(digits))
  input.value = shown.value
}

function change(direction: 1 | -1): void {
  amount.value = clamp((amount.value ?? props.min) + direction * props.step)
}
</script>

<template>
  <FieldFrame class="number-stepper" :field-id="fieldId" :label="label" :hint="hint" :error="error">
    <span class="number-stepper__row">
      <button
        class="number-stepper__button"
        type="button"
        :aria-label="decreaseLabel"
        :disabled="amount !== null && amount <= min"
        @click="change(-1)"
      >
        <SfxIcon name="minus" :size="20" />
      </button>
      <input
        :id="fieldId"
        class="number-stepper__input"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        :value="shown"
        :aria-invalid="error === '' ? undefined : true"
        :aria-describedby="describedBy(fieldId, hint, error)"
        @input="onInput"
      />
      <button
        class="number-stepper__button"
        type="button"
        :aria-label="increaseLabel"
        :disabled="amount !== null && amount >= max"
        @click="change(1)"
      >
        <SfxIcon name="plus" :size="20" />
      </button>
      <span v-if="unit !== ''" class="number-stepper__unit">{{ unit }}</span>
    </span>
  </FieldFrame>
</template>

<style scoped>
.number-stepper__row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.number-stepper__button {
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

.number-stepper__button:disabled {
  opacity: 0.45;
  cursor: default;
}

.number-stepper__input {
  width: 4rem;
  min-height: var(--touch-min);
  border: 2px solid var(--line-strong);
  border-radius: var(--radius-md);
  background: var(--card);
  color: var(--leash);
  font: 800 1.125rem/1 var(--font-text);
  text-align: center;
}

.number-stepper__input[aria-invalid='true'] {
  border-color: var(--leash);
}

.number-stepper__unit {
  color: var(--muted);
  font-weight: 700;
}
</style>
