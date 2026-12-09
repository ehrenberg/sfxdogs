<script setup lang="ts">
import { computed, useId } from 'vue'
import FieldFrame from './FieldFrame.vue'
import { describedBy } from './field'

const props = withDefaults(
  defineProps<{
    label: string
    hint?: string
    error?: string
    min?: string
    max?: string
    required?: boolean
    disabled?: boolean
    id?: string
  }>(),
  { hint: '', error: '', min: '', max: '', required: false, disabled: false, id: '' },
)

const date = defineModel<string>({ default: '' })
const generatedId = useId()
const fieldId = computed(() => (props.id === '' ? generatedId : props.id))
</script>

<template>
  <FieldFrame class="date-field" :field-id="fieldId" :label="label" :hint="hint" :error="error">
    <input
      :id="fieldId"
      v-model="date"
      class="date-field__input"
      type="date"
      :min="min === '' ? undefined : min"
      :max="max === '' ? undefined : max"
      :required="required"
      :disabled="disabled"
      :aria-invalid="error === '' ? undefined : true"
      :aria-describedby="describedBy(fieldId, hint, error)"
    />
  </FieldFrame>
</template>

<style scoped>
.date-field__input {
  display: block;
  width: 100%;
  min-width: 0;
  min-height: var(--touch-min);
  padding: var(--space-2) var(--space-4);
  border: 2px solid var(--line-strong);
  border-radius: var(--radius-md);
  background: var(--card);
  color: var(--leash);
  font: 400 1rem/1.4 var(--font-text);
}

.date-field__input[aria-invalid='true'] {
  border-color: var(--leash);
}

.date-field__input:disabled {
  opacity: 0.45;
}
</style>
