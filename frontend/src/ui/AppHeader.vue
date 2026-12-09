<script setup lang="ts">
import logo from '@design/logos/funkenhund.svg'
import WordMark from './WordMark.vue'

defineProps<{
  appName: string
}>()
</script>

<template>
  <header class="app-header">
    <p class="app-header__brand">
      <img class="app-header__logo" :src="logo" alt="" width="40" height="40" />
      <WordMark :name="appName" />
    </p>
    <div v-if="$slots.default" class="app-header__actions">
      <slot />
    </div>
  </header>
</template>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  min-height: var(--touch-min);
}

.app-header__brand {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  font-size: 1.125rem;
}

.app-header__logo {
  display: block;
}

.app-header__actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
</style>
