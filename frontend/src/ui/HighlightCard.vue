<script setup lang="ts">
import SfxIcon from './SfxIcon.vue'
import type { IconName } from './icons'

withDefaults(
  defineProps<{
    eyebrow: string
    text: string
    icon?: IconName
  }>(),
  { icon: 'erste-male' },
)
</script>

<template>
  <section class="highlight-card">
    <SfxIcon :name="icon" :size="28" />
    <div class="highlight-card__body">
      <p class="highlight-card__eyebrow">{{ eyebrow }}</p>
      <p class="highlight-card__text">{{ text }}</p>
    </div>
  </section>
</template>

<style scoped>
.highlight-card {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-xl);
  background: var(--spark-strong);
  color: var(--white);
}

.highlight-card__eyebrow {
  font-size: 0.8125rem;
  font-weight: 800;
}

.highlight-card__text {
  font-weight: 800;
  line-height: 1.3;
}
</style>
