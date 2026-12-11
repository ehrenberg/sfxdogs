<script setup lang="ts">
import { RouterLink } from 'vue-router'
import appIcon from '@design/logos/app-icon.svg'
import SfxIcon from './SfxIcon.vue'
import WordMark from './WordMark.vue'
import type { NavItem } from './navItem'

defineProps<{
  items: readonly NavItem[]
  label: string
  appName: string
  homePath: string
  homeLabel: string
}>()
</script>

<template>
  <aside class="sidebar">
    <p class="sidebar__brand">
      <RouterLink class="sidebar__home" :to="homePath" :aria-label="homeLabel">
        <img class="sidebar__logo" :src="appIcon" alt="" width="44" height="44" />
        <WordMark :name="appName" on-dark />
      </RouterLink>
    </p>
    <nav :aria-label="label">
      <ul class="sidebar__list">
        <li v-for="item in items" :key="item.path">
          <RouterLink class="sidebar__link" :to="item.path">
            <SfxIcon :name="item.icon" />
            <span>{{ item.label }}</span>
          </RouterLink>
        </li>
      </ul>
    </nav>
    <div v-if="$slots.footer" class="sidebar__footer">
      <slot name="footer" />
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  width: var(--sidebar-width);
  padding: var(--space-6) var(--space-4);
  background: var(--leash);
  color: var(--on-dark);
}

.sidebar__brand {
  margin: 0;
  padding: 0 var(--space-2);
  font-size: 1.625rem;
}

.sidebar__home {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--touch-min);
  border-radius: var(--radius-md);
  color: inherit;
  text-decoration: none;
}

.sidebar__home:focus-visible {
  outline-color: var(--on-dark);
}

.sidebar__logo {
  display: block;
}

.sidebar__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.sidebar__link {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--touch-min);
  padding: 0 var(--space-3);
  border-radius: var(--radius-md);
  color: var(--on-dark);
  font: 800 1rem/1 var(--font-text);
  text-decoration: none;
}

.sidebar__link[aria-current='page'] {
  background: var(--sun);
  color: var(--leash);
}

.sidebar__link:focus-visible {
  outline-color: var(--on-dark);
}

.sidebar__footer {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  margin-top: auto;
}
</style>
