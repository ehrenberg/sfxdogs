<script setup lang="ts">
withDefaults(
  defineProps<{
    legend: string
    legendHidden?: boolean
  }>(),
  { legendHidden: false },
)
</script>

<template>
  <fieldset class="choice-group">
    <legend class="choice-group__legend" :class="{ 'visually-hidden': legendHidden }">
      {{ legend }}
    </legend>
    <div class="choice-group__choices">
      <slot />
    </div>
  </fieldset>
</template>

<style scoped>
.choice-group {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.choice-group__legend {
  margin-bottom: var(--space-2);
  padding: 0;
  font: 800 0.875rem/1.2 var(--font-text);
}

.choice-group__choices {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
</style>
