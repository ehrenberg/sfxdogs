<script setup lang="ts">
import SfxIcon from './SfxIcon.vue'
import type { IconName } from './icons'

export type IconCircleTone = 'sun' | 'card' | 'spark-soft' | 'overlay'
export type IconCircleSize = 'sm' | 'md' | 'lg'

withDefaults(
  defineProps<{
    icon: IconName
    tone?: IconCircleTone
    size?: IconCircleSize
  }>(),
  { tone: 'sun', size: 'md' },
)

const iconSizes: Record<IconCircleSize, number> = { sm: 22, md: 24, lg: 30 }
</script>

<template>
  <span class="icon-circle" :class="[`icon-circle--${tone}`, `icon-circle--${size}`]">
    <SfxIcon :name="icon" :size="iconSizes[size]" />
  </span>
</template>

<style scoped>
.icon-circle {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 3rem;
  height: 3rem;
  border-radius: var(--radius-pill);
  background: var(--sun);
  color: var(--spark-strong);
}

.icon-circle--sm {
  width: var(--touch-min);
  height: var(--touch-min);
  color: var(--leash);
}

.icon-circle--lg {
  width: 4rem;
  height: 4rem;
}

.icon-circle--card {
  background: var(--card);
}

.icon-circle--spark-soft {
  background: var(--spark-soft);
}

.icon-circle--overlay {
  background: color-mix(in srgb, var(--white) 15%, transparent);
  color: inherit;
}
</style>
