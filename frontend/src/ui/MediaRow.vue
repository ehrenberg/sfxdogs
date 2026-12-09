<script setup lang="ts">
import IconCircle from './IconCircle.vue'
import type { IconCircleSize, IconCircleTone } from './IconCircle.vue'
import type { IconName } from './icons'

withDefaults(
  defineProps<{
    title: string
    text?: string
    icon?: IconName | ''
    iconTone?: IconCircleTone
    iconSize?: IconCircleSize
    display?: boolean
  }>(),
  { text: '', icon: '', iconTone: 'sun', iconSize: 'md', display: false },
)
</script>

<template>
  <div class="media-row" :class="{ 'media-row--display': display }">
    <slot name="media">
      <IconCircle v-if="icon !== ''" :icon="icon" :tone="iconTone" :size="iconSize" />
    </slot>
    <div class="media-row__body">
      <p class="media-row__title">{{ title }}</p>
      <p v-if="text !== ''" class="media-row__text">{{ text }}</p>
    </div>
    <slot name="trailing" />
  </div>
</template>

<style scoped>
.media-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.media-row__body {
  flex: 1;
  min-width: 0;
}

.media-row__title {
  font-weight: 800;
}

.media-row__text {
  font-size: 0.9375rem;
  line-height: 1.35;
}

.media-row--display .media-row__title {
  font: 600 1.1875rem/1.2 var(--font-display);
}

.media-row--display .media-row__text {
  color: var(--muted);
  font-size: 0.875rem;
  font-weight: 700;
}
</style>
