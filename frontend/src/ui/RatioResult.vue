<script setup lang="ts">
withDefaults(
  defineProps<{
    ratio: string
    sentence?: string
  }>(),
  { sentence: '' },
)
</script>

<template>
  <div class="ratio-result">
    <p class="ratio-result__ratio">{{ ratio }}</p>
    <p v-if="$slots.default || sentence !== ''" class="ratio-result__sentence">
      <slot>{{ sentence }}</slot>
    </p>
  </div>
</template>

<style scoped>
.ratio-result {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--card);
}

.ratio-result__ratio {
  color: var(--spark);
  font: 800 1.75rem/1.1 var(--font-display);
}

.ratio-result__sentence {
  margin-top: var(--space-1);
  font-size: 0.9375rem;
  line-height: 1.35;
}
</style>
