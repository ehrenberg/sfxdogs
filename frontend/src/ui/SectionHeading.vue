<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    level?: 2 | 3
    id?: string
  }>(),
  { level: 2, id: '' },
)
</script>

<template>
  <div class="section-heading">
    <component
      :is="`h${String(level)}`"
      :id="id === '' ? undefined : id"
      class="section-heading__title"
    >
      {{ title }}
    </component>
    <slot />
  </div>
</template>

<style scoped>
.section-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2);
}

.section-heading__title {
  font-size: 1.375rem;
  line-height: 1.15;
}

h3.section-heading__title {
  font-size: 1.125rem;
  font-weight: 600;
}
</style>
