<script setup lang="ts">
import SfxIcon from './SfxIcon.vue'
import type { IconName } from './icons'

withDefaults(
  defineProps<{
    label: string
    description?: string
    icon?: IconName | ''
    disabled?: boolean
  }>(),
  { description: '', icon: '', disabled: false },
)

const checked = defineModel<boolean>({ default: false })
</script>

<template>
  <button
    class="sfx-toggle"
    type="button"
    role="switch"
    :aria-checked="checked"
    :disabled="disabled"
    @click="checked = !checked"
  >
    <SfxIcon v-if="icon !== ''" :name="icon" />
    <span class="sfx-toggle__text">
      <span class="sfx-toggle__label">{{ label }}</span>
      <span v-if="description !== ''" class="sfx-toggle__description">{{ description }}</span>
    </span>
    <span class="sfx-toggle__track"><span class="sfx-toggle__thumb"></span></span>
  </button>
</template>

<style scoped>
.sfx-toggle {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: var(--touch-main);
  padding: var(--space-2) var(--space-1);
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--leash);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.sfx-toggle:disabled {
  opacity: 0.45;
  cursor: default;
}

.sfx-toggle__text {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.sfx-toggle__label {
  font-weight: 800;
}

.sfx-toggle__description {
  color: var(--muted);
  font-size: 0.875rem;
}

.sfx-toggle__track {
  position: relative;
  flex: none;
  width: 3.25rem;
  height: 2rem;
  border-radius: var(--radius-pill);
  background: var(--line-strong);
  transition: background-color 0.15s ease;
}

.sfx-toggle__thumb {
  position: absolute;
  top: var(--space-1);
  left: var(--space-1);
  width: 1.5rem;
  height: 1.5rem;
  border-radius: var(--radius-pill);
  background: var(--card);
  transition: transform 0.15s ease;
}

.sfx-toggle[aria-checked='true'] .sfx-toggle__track {
  background: var(--dusk);
}

.sfx-toggle[aria-checked='true'] .sfx-toggle__thumb {
  transform: translateX(1.25rem);
}

@media (prefers-reduced-motion: reduce) {
  .sfx-toggle__track,
  .sfx-toggle__thumb {
    transition: none;
  }
}
</style>
