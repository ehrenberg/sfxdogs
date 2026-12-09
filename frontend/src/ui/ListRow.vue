<script setup lang="ts">
import ActionElement from './ActionElement.vue'
import SfxBadge from './SfxBadge.vue'
import SfxIcon from './SfxIcon.vue'
import type { IconName } from './icons'

defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    title: string
    subtitle?: string
    icon?: IconName | ''
    badge?: string
    to?: string
    href?: string
  }>(),
  { subtitle: '', icon: '', badge: '', to: '', href: '' },
)
</script>

<template>
  <li class="list-row">
    <ActionElement class="list-row__action" :to="to" :href="href" v-bind="$attrs">
      <SfxIcon v-if="icon !== ''" :name="icon" />
      <span class="list-row__text">
        <span class="list-row__title">{{ title }}</span>
        <span v-if="subtitle !== ''" class="list-row__subtitle">{{ subtitle }}</span>
      </span>
      <slot name="trailing">
        <SfxBadge v-if="badge !== ''" tone="calm">{{ badge }}</SfxBadge>
        <SfxIcon v-else name="chevron-rechts" :size="20" />
      </slot>
    </ActionElement>
  </li>
</template>

<style scoped>
.list-row__action {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: var(--touch-main);
  padding: var(--space-2) var(--space-1);
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--leash);
  font: inherit;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}

.list-row__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.list-row__title {
  font-weight: 800;
}

.list-row__subtitle {
  color: var(--muted);
  font-size: 0.8125rem;
  font-weight: 700;
}
</style>
