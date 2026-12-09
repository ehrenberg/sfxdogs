<script setup lang="ts">
export type CardTone = 'card' | 'dusk' | 'dusk-soft' | 'spark' | 'spark-soft' | 'plain'

withDefaults(
  defineProps<{
    tone?: CardTone
    as?: 'section' | 'div' | 'article' | 'li'
    compact?: boolean
  }>(),
  { tone: 'card', as: 'section', compact: false },
)
</script>

<template>
  <component
    :is="as"
    class="sfx-card"
    :class="[`sfx-card--${tone}`, { 'sfx-card--compact': compact }]"
  >
    <slot />
  </component>
</template>

<style scoped>
.sfx-card {
  padding: var(--space-4);
  border-radius: var(--radius-xl);
  background: var(--card);
  color: var(--leash);
}

.sfx-card--compact {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-lg);
}

.sfx-card--dusk {
  background: var(--dusk);
  color: var(--white);
}

.sfx-card--dusk-soft {
  background: var(--dusk-soft);
}

.sfx-card--spark {
  background: var(--spark-strong);
  color: var(--white);
}

.sfx-card--spark-soft {
  background: var(--spark-soft);
}

.sfx-card--plain {
  padding: 0;
  border-radius: 0;
  background: transparent;
}
</style>
