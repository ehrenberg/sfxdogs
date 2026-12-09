<script setup lang="ts">
import { useId } from 'vue'
import TagChip from './TagChip.vue'
import type { IconName } from './icons'

export interface ChipOption {
  value: string
  label: string
  icon?: IconName
}

const props = withDefaults(
  defineProps<{
    options: readonly ChipOption[]
    label: string
    labelHidden?: boolean
    hint?: string
    multiple?: boolean
    required?: boolean
    addLabel?: string
  }>(),
  { labelHidden: false, hint: '', multiple: false, required: false, addLabel: '' },
)

const emit = defineEmits<{
  add: []
}>()

const selected = defineModel<string[]>({ default: () => [] })
const labelId = useId()

function toggle(value: string): void {
  const isSelected = selected.value.includes(value)
  if (isSelected) {
    if (props.required && selected.value.length === 1) {
      return
    }
    selected.value = selected.value.filter((entry) => entry !== value)
  } else {
    selected.value = props.multiple ? [...selected.value, value] : [value]
  }
}
</script>

<template>
  <div class="chip-group" role="group" :aria-labelledby="labelId">
    <div class="chip-group__head" :class="{ 'visually-hidden': labelHidden && hint === '' }">
      <p :id="labelId" class="chip-group__label" :class="{ 'visually-hidden': labelHidden }">
        {{ label }}
      </p>
      <p v-if="hint !== ''" class="chip-group__hint">{{ hint }}</p>
    </div>
    <div class="chip-group__chips">
      <TagChip
        v-for="option in options"
        :key="option.value"
        :model-value="selected.includes(option.value)"
        :icon="option.icon ?? ''"
        @update:model-value="toggle(option.value)"
      >
        {{ option.label }}
      </TagChip>
      <TagChip v-if="addLabel !== ''" variant="add" @click="emit('add')">{{ addLabel }}</TagChip>
    </div>
  </div>
</template>

<style scoped>
.chip-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.chip-group__label {
  font: 800 0.875rem/1.2 var(--font-text);
}

.chip-group__hint {
  margin-top: var(--space-1);
  color: var(--muted);
  font-size: 0.875rem;
}

.chip-group__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>
