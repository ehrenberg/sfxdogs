<script setup lang="ts">
import ActionElement from './ActionElement.vue'

export type ButtonVariant =
  'primary' | 'spark' | 'soft' | 'sun' | 'ghost' | 'dashed' | 'text' | 'icon'

withDefaults(
  defineProps<{
    variant?: ButtonVariant
    main?: boolean
    block?: boolean
    type?: 'button' | 'submit'
    to?: string
    href?: string
  }>(),
  { variant: 'primary', main: false, block: false, type: 'button', to: '', href: '' },
)
</script>

<template>
  <ActionElement
    class="sfx-button"
    :class="[`sfx-button--${variant}`, { 'sfx-button--main': main, 'sfx-button--block': block }]"
    :type="type"
    :to="to"
    :href="href"
  >
    <slot />
  </ActionElement>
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
  text-align: center;
  text-decoration: none;
  cursor: pointer;
}

.sfx-button--main {
  min-height: var(--touch-main);
  padding: 0 var(--space-6);
}

.sfx-button--block {
  display: flex;
  width: 100%;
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

.sfx-button--sun {
  background: var(--sun);
  color: var(--leash);
}

.sfx-button--ghost {
  background: transparent;
  color: var(--leash);
  box-shadow: inset 0 0 0 2px var(--leash);
}

.sfx-button--dashed {
  border: 2px dashed var(--line-strong);
  background: transparent;
  color: var(--leash);
}

.sfx-button--text {
  padding: 0 var(--space-2);
  background: transparent;
  color: inherit;
  font-size: 1rem;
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
