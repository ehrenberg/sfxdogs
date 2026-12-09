<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    eyebrow?: string
    sub?: string
  }>(),
  { eyebrow: '', sub: '' },
)
</script>

<template>
  <div class="page-title">
    <p v-if="eyebrow !== ''" class="page-title__meta">{{ eyebrow }}</p>
    <h1 class="page-title__title">{{ title }}</h1>
    <p v-if="sub !== ''" class="page-title__meta">{{ sub }}</p>
  </div>
</template>

<style scoped>
.page-title__title {
  line-height: 1.05;
}

.page-title__meta {
  color: var(--muted);
  font-size: 0.875rem;
  font-weight: 700;
}

@media (min-width: 960px) {
  .page-title__title {
    font-size: 2.75rem;
  }
}
</style>
