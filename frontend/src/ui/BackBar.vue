<script setup lang="ts">
import SfxButton from './SfxButton.vue'
import SfxIcon from './SfxIcon.vue'
import type { IconName } from './icons'

withDefaults(
  defineProps<{
    backLabel?: string
    label?: string
    icon?: IconName
    to?: string
  }>(),
  { backLabel: 'Zurück', label: '', icon: 'pfeil-links', to: '' },
)

const emit = defineEmits<{
  back: []
}>()
</script>

<template>
  <div class="back-bar">
    <SfxButton variant="icon" :to="to" :aria-label="backLabel" @click="emit('back')">
      <SfxIcon :name="icon" :size="22" />
    </SfxButton>
    <span class="back-bar__label">{{ label }}</span>
    <slot />
  </div>
</template>

<style scoped>
.back-bar {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: var(--touch-min);
}

.back-bar__label {
  flex: 1;
  font-size: 0.9375rem;
  font-weight: 800;
}
</style>
