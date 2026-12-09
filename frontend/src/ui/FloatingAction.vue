<script setup lang="ts">
import SfxButton from './SfxButton.vue'
import SfxIcon from './SfxIcon.vue'
import type { IconName } from './icons'

withDefaults(
  defineProps<{
    icon?: IconName
    to?: string
  }>(),
  { icon: 'plus', to: '' },
)
</script>

<template>
  <SfxButton class="floating-action" main :to="to">
    <SfxIcon :name="icon" :size="20" />
    <slot />
  </SfxButton>
</template>

<style scoped>
.floating-action {
  position: fixed;
  right: var(--space-4);
  bottom: calc(var(--nav-height) + var(--space-4) + env(safe-area-inset-bottom, 0px));
  z-index: 1;
  box-shadow: var(--shadow-float);
}

@media (min-width: 960px) {
  .floating-action {
    right: var(--space-8);
    bottom: var(--space-8);
  }
}
</style>
