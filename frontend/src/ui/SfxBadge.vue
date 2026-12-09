<script setup lang="ts">
export type BadgeTone = 'leash' | 'dusk' | 'calm'

withDefaults(
  defineProps<{
    tone?: BadgeTone
  }>(),
  { tone: 'leash' },
)
</script>

<template>
  <span class="sfx-badge" :class="`sfx-badge--${tone}`"><slot /></span>
</template>

<style scoped>
.sfx-badge {
  display: inline-block;
  flex: none;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-pill);
  font: 800 0.75rem/1rem var(--font-text);
}

.sfx-badge--leash {
  background: var(--leash);
  color: var(--on-dark);
}

.sfx-badge--dusk {
  background: var(--dusk);
  color: var(--white);
}

.sfx-badge--calm {
  background: var(--calm);
  color: var(--leash);
}
</style>
