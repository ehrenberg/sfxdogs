<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  value: number
  label: string
}>()

const percent = computed(() => Math.round(Math.min(1, Math.max(0, props.value)) * 100))
const fill = computed(() => ({ '--progress': `${String(percent.value)}%` }))
</script>

<template>
  <div
    class="progress-bar"
    role="progressbar"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="percent"
    :aria-label="label"
    :style="fill"
  >
    <span class="progress-bar__fill"></span>
  </div>
</template>

<style scoped>
.progress-bar {
  height: var(--space-3);
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: var(--sun-deep);
}

.progress-bar__fill {
  display: block;
  width: var(--progress);
  height: 100%;
  border-radius: var(--radius-pill);
  background: var(--spark);
}
</style>
