<script setup lang="ts">
import SfxIcon from './SfxIcon.vue'

withDefaults(
  defineProps<{
    text: string
    meta?: readonly string[]
    firstTime?: boolean
    firstTimeLabel?: string
  }>(),
  { meta: () => [], firstTime: false, firstTimeLabel: 'Erstes Mal' },
)
</script>

<template>
  <article class="entry-card">
    <div class="entry-card__main">
      <p class="entry-card__text">{{ text }}</p>
      <p v-if="meta.length > 0" class="entry-card__meta">{{ meta.join(' · ') }}</p>
    </div>
    <span v-if="firstTime" class="entry-card__star">
      <SfxIcon name="erste-male" :size="22" :label="firstTimeLabel" />
    </span>
  </article>
</template>

<style scoped>
.entry-card {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--card);
}

.entry-card__main {
  flex: 1;
  min-width: 0;
}

.entry-card__text {
  line-height: 1.35;
}

.entry-card__meta {
  margin-top: var(--space-1);
  color: var(--muted);
  font-size: 0.8125rem;
  font-weight: 700;
}

.entry-card__star {
  flex: none;
  color: var(--spark);
}
</style>
