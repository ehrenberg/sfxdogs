<script setup lang="ts">
import SfxIcon from './SfxIcon.vue'
import { errorId, hintId } from './field'

withDefaults(
  defineProps<{
    fieldId: string
    label: string
    hint?: string
    error?: string
  }>(),
  { hint: '', error: '' },
)
</script>

<template>
  <div class="field-frame">
    <label class="field-frame__label" :for="fieldId">{{ label }}</label>
    <slot />
    <p v-if="hint !== ''" :id="hintId(fieldId)" class="field-frame__hint">{{ hint }}</p>
    <p v-if="error !== ''" :id="errorId(fieldId)" class="field-frame__error">
      <SfxIcon name="info" :size="18" />
      <span>{{ error }}</span>
    </p>
  </div>
</template>

<style scoped>
.field-frame {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.field-frame__label {
  font: 800 0.875rem/1.2 var(--font-text);
}

.field-frame__hint {
  color: var(--muted);
  font-size: 0.875rem;
}

.field-frame__error {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  font-size: 0.875rem;
  font-weight: 700;
}
</style>
