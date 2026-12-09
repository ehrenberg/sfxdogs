<script setup lang="ts">
import { computed, useId } from 'vue'
import FieldFrame from './FieldFrame.vue'
import { describedBy } from './field'

const props = withDefaults(
  defineProps<{
    label: string
    hint?: string
    error?: string
    rows?: number
    required?: boolean
    disabled?: boolean
    id?: string
  }>(),
  { hint: '', error: '', rows: 3, required: false, disabled: false, id: '' },
)

const text = defineModel<string>({ default: '' })
const generatedId = useId()
const fieldId = computed(() => (props.id === '' ? generatedId : props.id))
</script>

<template>
  <FieldFrame class="text-area" :field-id="fieldId" :label="label" :hint="hint" :error="error">
    <textarea
      :id="fieldId"
      v-model="text"
      class="text-area__input"
      :rows="rows"
      :required="required"
      :disabled="disabled"
      :aria-invalid="error === '' ? undefined : true"
      :aria-describedby="describedBy(fieldId, hint, error)"
    ></textarea>
  </FieldFrame>
</template>

<style scoped>
.text-area__input {
  display: block;
  width: 100%;
  min-height: var(--touch-min);
  padding: var(--space-2) var(--space-4);
  border: 2px solid var(--line-strong);
  border-radius: var(--radius-md);
  background: var(--card);
  color: var(--leash);
  font: 400 1rem/1.4 var(--font-text);
  resize: none;
}

.text-area__input[aria-invalid='true'] {
  border-color: var(--leash);
}

.text-area__input:disabled {
  opacity: 0.45;
}
</style>
