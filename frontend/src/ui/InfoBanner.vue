<script setup lang="ts">
import SfxIcon from './SfxIcon.vue'
import type { IconName } from './icons'

withDefaults(
  defineProps<{
    title?: string
    icon?: IconName
    live?: boolean
  }>(),
  { title: '', icon: 'info', live: false },
)
</script>

<template>
  <div class="info-banner" :role="live ? 'status' : undefined">
    <span class="info-banner__icon"><SfxIcon :name="icon" /></span>
    <div class="info-banner__body">
      <p v-if="title !== ''" class="info-banner__title">{{ title }}</p>
      <div v-if="$slots.default" class="info-banner__text">
        <slot />
      </div>
      <div v-if="$slots.action" class="info-banner__action">
        <slot name="action" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.info-banner {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--dusk-soft);
  color: var(--leash);
}

.info-banner__icon {
  flex: none;
  color: var(--dusk);
}

.info-banner__body {
  flex: 1;
  min-width: 0;
}

.info-banner__title {
  font-weight: 800;
}

.info-banner__text {
  font-size: 0.9375rem;
  line-height: 1.35;
}

.info-banner__action {
  margin-left: calc(var(--space-2) * -1);
  color: var(--dusk);
}
</style>
