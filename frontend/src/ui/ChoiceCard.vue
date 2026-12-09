<script setup lang="ts">
import SfxBadge from './SfxBadge.vue'
import SfxIcon from './SfxIcon.vue'
import type { IconName } from './icons'

withDefaults(
  defineProps<{
    value: string
    name: string
    title: string
    text?: string
    badge?: string
    icon?: IconName | ''
    plain?: boolean
  }>(),
  { text: '', badge: '', icon: '', plain: false },
)

const picked = defineModel<string>({ required: true })
</script>

<template>
  <label
    class="choice-card"
    :class="{ 'choice-card--plain': plain, 'choice-card--checked': picked === value }"
  >
    <input v-model="picked" class="choice-card__input" type="radio" :name="name" :value="value" />
    <span class="choice-card__body">
      <span class="choice-card__head">
        <span class="choice-card__title">{{ title }}</span>
        <SfxBadge v-if="badge !== ''" tone="dusk">{{ badge }}</SfxBadge>
      </span>
      <span v-if="text !== ''" class="choice-card__text">{{ text }}</span>
    </span>
    <span v-if="icon !== ''" class="choice-card__icon"><SfxIcon :name="icon" :size="26" /></span>
  </label>
</template>

<style scoped>
.choice-card {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  min-height: var(--touch-min);
  padding: var(--space-4);
  border: 2px solid var(--line-strong);
  border-radius: var(--radius-xl);
  background: var(--card);
  cursor: pointer;
}

.choice-card--checked {
  border-color: var(--leash);
  box-shadow: inset 0 0 0 1px var(--leash);
}

.choice-card:has(:focus-visible) {
  outline: 3px solid var(--focus);
  outline-offset: 2px;
}

.choice-card__input {
  flex: none;
  width: 1.375rem;
  height: 1.375rem;
  margin: 2px 0 0;
  accent-color: var(--leash);
}

.choice-card__input:focus-visible {
  outline: none;
}

.choice-card__body {
  flex: 1;
  min-width: 0;
}

.choice-card__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.choice-card__title {
  font: 600 1.1875rem/1.2 var(--font-display);
}

.choice-card__text {
  display: block;
  margin-top: var(--space-1);
  font-size: 0.9375rem;
}

.choice-card__icon {
  flex: none;
  color: var(--dusk);
}

.choice-card--plain {
  padding: var(--space-3) 0;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  box-shadow: none;
}

.choice-card--plain .choice-card__title {
  font: 800 1rem/1.3 var(--font-text);
}

.choice-card--plain .choice-card__text {
  margin-top: 0;
  color: var(--muted);
  font-size: 0.875rem;
  font-weight: 700;
}
</style>
