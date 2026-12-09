<script setup lang="ts">
import SfxIcon from './SfxIcon.vue'

withDefaults(
  defineProps<{
    text: string
    nextLabel?: string
  }>(),
  { nextLabel: 'Nächste Affirmation' },
)

const emit = defineEmits<{
  next: []
}>()
</script>

<template>
  <section class="affirmation-card">
    <p class="affirmation-card__text" aria-live="polite">{{ text }}</p>
    <button
      v-if="nextLabel !== ''"
      class="affirmation-card__next"
      type="button"
      :aria-label="nextLabel"
      @click="emit('next')"
    >
      <SfxIcon name="pfeil-rechts" :size="20" />
    </button>
  </section>
</template>

<style scoped>
.affirmation-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-xl);
  background: var(--dusk);
  color: var(--white);
}

.affirmation-card__text {
  font: 600 1.1875rem/1.2 var(--font-display);
}

.affirmation-card__next {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: var(--touch-min);
  height: var(--touch-min);
  border: 0;
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--white) 15%, transparent);
  color: var(--white);
  cursor: pointer;
}

.affirmation-card__next:focus-visible {
  outline-color: var(--white);
}

@media (min-width: 960px) {
  .affirmation-card {
    padding: var(--space-6);
  }

  .affirmation-card__text {
    font-size: 1.625rem;
  }
}
</style>
