<script setup lang="ts">
import ActionElement from './ActionElement.vue'
import SfxIcon from './SfxIcon.vue'
import type { IconName } from './icons'

withDefaults(
  defineProps<{
    label: string
    icon?: IconName | ''
    to?: string
  }>(),
  { icon: '', to: '' },
)
</script>

<template>
  <ActionElement class="status-pill" :to="to">
    <SfxIcon v-if="icon !== ''" :name="icon" :size="18" />
    <span>{{ label }}</span>
  </ActionElement>
</template>

<style scoped>
.status-pill {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: var(--touch-min);
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--card);
  color: var(--leash);
  font: 800 0.8125rem/1 var(--font-text);
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
}
</style>
