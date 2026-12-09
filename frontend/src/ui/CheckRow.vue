<script setup lang="ts">
import SfxIcon from './SfxIcon.vue'
import type { IconName } from './icons'

withDefaults(
  defineProps<{
    label: string
    icon?: IconName | ''
  }>(),
  { icon: '' },
)

const checked = defineModel<boolean>({ default: false })
</script>

<template>
  <label class="check-row">
    <input v-model="checked" class="check-row__input" type="checkbox" />
    <span v-if="icon !== ''" class="check-row__icon"><SfxIcon :name="icon" :size="22" /></span>
    <span class="check-row__label">{{ label }}</span>
  </label>
</template>

<style scoped>
.check-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 3.25rem;
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--spark-soft);
  font-weight: 800;
  cursor: pointer;
}

.check-row:has(:focus-visible) {
  outline: 3px solid var(--focus);
  outline-offset: 2px;
}

.check-row__input {
  flex: none;
  width: 1.5rem;
  height: 1.5rem;
  margin: 0;
  accent-color: var(--spark-strong);
}

.check-row__input:focus-visible {
  outline: none;
}

.check-row__icon {
  flex: none;
  color: var(--spark-strong);
}
</style>
