<script setup lang="ts">
import ActionElement from './ActionElement.vue'
import IconCircle from './IconCircle.vue'
import SfxIcon from './SfxIcon.vue'
import type { IconName } from './icons'

withDefaults(
  defineProps<{
    title: string
    text?: string
    icon?: IconName
    to?: string
    href?: string
  }>(),
  { text: '', icon: 'wolke-haken', to: '', href: '' },
)
</script>

<template>
  <ActionElement class="invite-card" :to="to" :href="href">
    <IconCircle :icon="icon" tone="overlay" />
    <span class="invite-card__body">
      <span class="invite-card__title">{{ title }}</span>
      <span v-if="text !== ''" class="invite-card__text">{{ text }}</span>
    </span>
    <SfxIcon name="chevron-rechts" :size="22" />
  </ActionElement>
</template>

<style scoped>
.invite-card {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: var(--touch-main);
  padding: var(--space-3) var(--space-4);
  border: 0;
  border-radius: var(--radius-xl);
  background: var(--dusk);
  color: var(--white);
  font: inherit;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}

.invite-card:focus-visible {
  outline-color: var(--leash);
}

.invite-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.invite-card__title {
  font: 600 1.1875rem/1.2 var(--font-display);
}

.invite-card__text {
  font-size: 0.875rem;
}
</style>
