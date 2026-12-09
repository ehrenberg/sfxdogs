<script setup lang="ts">
import SfxIcon from './SfxIcon.vue'
import type { IconName } from './icons'

const props = withDefaults(
  defineProps<{
    variant?: 'toggle' | 'add'
    icon?: IconName | ''
  }>(),
  { variant: 'toggle', icon: '' },
)

const pressed = defineModel<boolean>({ default: false })

function onClick(): void {
  if (props.variant === 'toggle') {
    pressed.value = !pressed.value
  }
}
</script>

<template>
  <button
    class="tag-chip"
    :class="{ 'tag-chip--add': variant === 'add' }"
    type="button"
    :aria-pressed="variant === 'toggle' ? pressed : undefined"
    @click="onClick"
  >
    <SfxIcon v-if="variant === 'add'" name="plus" :size="18" />
    <SfxIcon v-else-if="icon !== ''" :name="icon" :size="18" />
    <slot />
  </button>
</template>

<style scoped>
.tag-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: var(--touch-min);
  padding: 0 var(--space-4);
  border: 2px solid var(--line-strong);
  border-radius: var(--radius-pill);
  background: var(--card);
  color: var(--leash);
  font: 700 0.9375rem/1 var(--font-text);
  cursor: pointer;
}

.tag-chip[aria-pressed='true'] {
  border-color: var(--leash);
  background: var(--leash);
  color: var(--on-dark);
}

.tag-chip--add {
  border-style: dashed;
}
</style>
