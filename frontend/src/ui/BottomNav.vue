<script setup lang="ts">
import { RouterLink } from 'vue-router'
import SfxIcon from './SfxIcon.vue'
import type { NavItem } from './navItem'

defineProps<{
  items: readonly NavItem[]
  label: string
}>()
</script>

<template>
  <nav class="bottom-nav" :aria-label="label">
    <ul class="bottom-nav__list">
      <li v-for="item in items" :key="item.path" class="bottom-nav__item">
        <RouterLink class="bottom-nav__link" :to="item.path">
          <span class="bottom-nav__icon">
            <SfxIcon :name="item.icon" />
          </span>
          <span class="bottom-nav__label">{{ item.label }}</span>
        </RouterLink>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.bottom-nav {
  height: calc(var(--nav-height) + env(safe-area-inset-bottom, 0px));
  padding: var(--space-2) var(--space-2) calc(var(--space-3) + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--line);
  background: var(--card);
}

.bottom-nav__list {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  height: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}

.bottom-nav__item {
  display: flex;
}

.bottom-nav__link {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  min-height: var(--touch-min);
  border-radius: var(--radius-md);
  color: var(--leash);
  font: 800 0.75rem/1 var(--font-text);
  text-decoration: none;
}

.bottom-nav__icon {
  display: inline-flex;
  padding: var(--space-1) var(--space-4);
  border-radius: var(--radius-pill);
}

.bottom-nav__link[aria-current='page'] {
  color: var(--spark-strong);
}

.bottom-nav__link[aria-current='page'] .bottom-nav__icon {
  background: var(--spark-soft);
}
</style>
