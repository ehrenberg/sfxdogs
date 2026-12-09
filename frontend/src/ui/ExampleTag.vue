<script setup lang="ts">
withDefaults(
  defineProps<{
    label?: string
  }>(),
  { label: 'Beispiel' },
)
</script>

<template>
  <span class="example-tag">{{ label }}</span>
</template>

<style scoped>
.example-tag {
  display: inline-block;
  flex: none;
  padding: 1px var(--space-2);
  border: 1.5px dashed var(--muted);
  border-radius: var(--radius-pill);
  color: var(--muted);
  font: 800 0.75rem/1rem var(--font-text);
}
</style>
