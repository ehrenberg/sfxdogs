<script setup lang="ts">
import { RouterLink } from 'vue-router'
import logo from '@design/logos/funkenhund.svg'
import WordMark from './WordMark.vue'

defineProps<{
  appName: string
  homePath: string
  homeLabel: string
}>()
</script>

<template>
  <header class="app-header">
    <p class="app-header__brand">
      <RouterLink class="app-header__home" :to="homePath" :aria-label="homeLabel">
        <img class="app-header__logo" :src="logo" alt="" width="40" height="40" />
        <WordMark :name="appName" />
      </RouterLink>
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
  margin: 0;
  font-size: 1.125rem;
}

.app-header__home {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: var(--touch-min);
  border-radius: var(--radius-md);
  color: inherit;
  text-decoration: none;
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
