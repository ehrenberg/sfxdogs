<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    current: number
    total: number
    label?: string
  }>(),
  { label: '' },
)

const name = computed(() =>
  props.label === '' ? `Schritt ${String(props.current)} von ${String(props.total)}` : props.label,
)
</script>

<template>
  <div class="progress-dots" role="img" :aria-label="name">
    <span
      v-for="step in total"
      :key="step"
      class="progress-dots__dot"
      :class="{ 'progress-dots__dot--current': step === current }"
    ></span>
  </div>
</template>

<style scoped>
.progress-dots {
  display: flex;
  justify-content: center;
  gap: var(--space-2);
}

.progress-dots__dot {
  width: var(--space-2);
  height: var(--space-2);
  border-radius: var(--radius-pill);
  background: var(--sun-line);
}

.progress-dots__dot--current {
  width: var(--space-6);
  background: var(--leash);
}
</style>
