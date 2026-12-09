<script setup lang="ts">
import SfxIcon from './SfxIcon.vue'
import type { IconName } from './icons'

defineProps<{
  icon: IconName
  text: string
}>()
</script>

<template>
  <div class="empty-state">
    <span class="empty-state__circle">
      <SfxIcon :name="icon" :size="32" />
    </span>
    <p class="empty-state__text">{{ text }}</p>
    <div v-if="$slots.default" class="empty-state__action">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-8) var(--space-4);
  border-radius: var(--radius-xl);
  background: var(--card);
  text-align: center;
}

.empty-state__circle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--space-12);
  height: var(--space-12);
  padding: var(--space-2);
  border-radius: var(--radius-pill);
  background: var(--sun);
  color: var(--leash);
}

.empty-state__text {
  max-width: 28ch;
  margin: 0;
  font-weight: 700;
}

.empty-state__action {
  margin-top: var(--space-1);
}
</style>
