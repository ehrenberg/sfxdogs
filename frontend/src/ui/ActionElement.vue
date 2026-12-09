<script setup lang="ts">
import { RouterLink } from 'vue-router'

withDefaults(
  defineProps<{
    to?: string
    href?: string
    type?: 'button' | 'submit'
  }>(),
  { to: '', href: '', type: 'button' },
)
</script>

<template>
  <RouterLink v-if="to !== ''" :to="to"><slot /></RouterLink>
  <a v-else-if="href !== ''" :href="href"><slot /></a>
  <button v-else :type="type"><slot /></button>
</template>
