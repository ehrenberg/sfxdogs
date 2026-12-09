<script setup lang="ts">
import IconCircle from './IconCircle.vue'
import type { IconCircleTone } from './IconCircle.vue'
import type { IconName } from './icons'

withDefaults(
  defineProps<{
    icon: IconName
    text: string
    title?: string
    iconTone?: IconCircleTone
    plain?: boolean
  }>(),
  { title: '', iconTone: 'sun', plain: false },
)
</script>

<template>
  <div class="empty-state" :class="{ 'empty-state--plain': plain }">
    <IconCircle :icon="icon" :tone="iconTone" size="lg" />
    <h2 v-if="title !== ''" class="empty-state__title">{{ title }}</h2>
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
  gap: var(--space-2);
  padding: var(--space-6) var(--space-4);
  border-radius: var(--radius-xl);
  background: var(--card);
  text-align: center;
}

.empty-state--plain {
  padding: var(--space-2) 0;
  background: transparent;
}

.empty-state__title {
  font-size: 1.375rem;
}

.empty-state__text {
  max-width: 17.5rem;
  margin: 0;
}

.empty-state__action {
  margin-top: var(--space-1);
}
</style>
