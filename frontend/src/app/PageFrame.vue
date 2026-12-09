<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    lead?: string
  }>(),
  { lead: '' },
)
</script>

<template>
  <article class="page-frame">
    <header class="page-frame__header">
      <h1>{{ title }}</h1>
      <p v-if="lead" class="page-frame__lead">{{ lead }}</p>
    </header>
    <slot />
  </article>
</template>

<style scoped>
.page-frame {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.page-frame__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.page-frame__lead {
  color: var(--muted);
  font-weight: 700;
}
</style>
