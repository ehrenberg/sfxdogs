<script setup lang="ts">
import { computed } from 'vue'
import TopBar from '@/app/TopBar.vue'
import { dataLayer } from '@/app/dataLayer'
import { formatLongDate } from '@/app/dates'
import { useDogsStore } from '@/features/hunde/store'
import PageTitle from '@/ui/PageTitle.vue'

const dogs = useDogsStore()
const today = computed(() => dataLayer().clock())
const title = computed(() => `Heute mit ${dogs.currentDog?.name ?? 'deinem Hund'}`)
</script>

<template>
  <article class="heute">
    <TopBar />
    <PageTitle :title="title" :eyebrow="formatLongDate(today)" />
  </article>
</template>

<style scoped>
.heute {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
</style>
