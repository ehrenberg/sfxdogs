<script setup lang="ts">
import { computed } from 'vue'
import { iconBody } from './icons'
import type { IconName } from './icons'

const props = withDefaults(
  defineProps<{
    name: IconName
    label?: string
    size?: number
  }>(),
  { label: '', size: 24 },
)

const body = computed(() => iconBody(props.name))
const accessibility = computed(() =>
  props.label === ''
    ? { 'aria-hidden': true as const }
    : { role: 'img', 'aria-label': props.label },
)
</script>

<template>
  <svg
    class="sfx-icon"
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    :width="size"
    :height="size"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    focusable="false"
    v-bind="accessibility"
    :innerHTML="body"
  />
</template>

<style scoped>
.sfx-icon {
  flex: none;
  display: block;
}
</style>
