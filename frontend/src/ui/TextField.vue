<script setup lang="ts">
import { computed, useId } from 'vue'
import FieldFrame from './FieldFrame.vue'
import { describedBy } from './field'

const props = withDefaults(
  defineProps<{
    label: string
    hint?: string
    error?: string
    unit?: string
    type?: 'text' | 'email' | 'search' | 'tel' | 'url'
    inputmode?: 'text' | 'numeric' | 'decimal' | 'email' | 'search' | 'tel' | 'url'
    autocomplete?: string
    required?: boolean
    disabled?: boolean
    id?: string
  }>(),
  {
    hint: '',
    error: '',
    unit: '',
    type: 'text',
    inputmode: 'text',
    autocomplete: 'off',
    required: false,
    disabled: false,
    id: '',
  },
)

const text = defineModel<string>({ default: '' })
const generatedId = useId()
const fieldId = computed(() => (props.id === '' ? generatedId : props.id))
</script>

<template>
  <FieldFrame class="text-field" :field-id="fieldId" :label="label" :hint="hint" :error="error">
    <span class="text-field__row">
      <input
        :id="fieldId"
        v-model="text"
        class="text-field__input"
        :type="type"
        :inputmode="inputmode"
        :autocomplete="autocomplete"
        :required="required"
        :disabled="disabled"
        :aria-invalid="error === '' ? undefined : true"
        :aria-describedby="describedBy(fieldId, hint, error)"
      />
      <span v-if="unit !== ''" class="text-field__unit">{{ unit }}</span>
    </span>
  </FieldFrame>
</template>

<style scoped>
.text-field__row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.text-field__input {
  flex: 1;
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

.text-field__input[aria-invalid='true'] {
  border-color: var(--leash);
}

.text-field__input:disabled {
  opacity: 0.45;
}

.text-field__unit {
  color: var(--muted);
  font-weight: 700;
}
</style>
