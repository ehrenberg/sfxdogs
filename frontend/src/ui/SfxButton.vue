<script setup lang="ts">
export type ButtonVariant = 'primary' | 'spark' | 'soft' | 'ghost' | 'icon'

withDefaults(
  defineProps<{
    variant?: ButtonVariant
    main?: boolean
    type?: 'button' | 'submit'
  }>(),
  { variant: 'primary', main: false, type: 'button' },
)
</script>

<template>
  <button
    class="sfx-button"
    :class="[`sfx-button--${variant}`, { 'sfx-button--main': main }]"
    :type="type"
  >
    <slot />
  </button>
</template>

<style scoped>
.sfx-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: var(--touch-min);
  padding: 0 var(--space-4);
  border: 0;
  border-radius: var(--radius-lg);
  font: 800 1.0625rem/1 var(--font-text);
  cursor: pointer;
}

.sfx-button--main {
  min-height: var(--touch-main);
  padding: 0 var(--space-6);
}

.sfx-button--primary {
  background: var(--leash);
  color: var(--on-dark);
}

.sfx-button--spark {
  background: var(--spark-strong);
  color: var(--white);
}

.sfx-button--soft {
  background: var(--card);
  color: var(--leash);
}

.sfx-button--ghost {
  background: transparent;
  color: var(--leash);
  box-shadow: inset 0 0 0 2px var(--leash);
}

.sfx-button--icon {
  width: var(--touch-min);
  padding: 0;
  border-radius: var(--radius-md);
  background: var(--card);
  color: var(--leash);
}

.sfx-button:disabled {
  opacity: 0.45;
  cursor: default;
}
</style>
