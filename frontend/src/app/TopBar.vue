<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useDogsStore } from '@/features/hunde/store'
import AppHeader from '@/ui/AppHeader.vue'
import DogSwitcher from '@/ui/DogSwitcher.vue'
import { appName, homeLabel, homePath } from './navigation'
import { useDogOptions } from './useDogOptions'

const dogs = useDogsStore()
const router = useRouter()
const options = useDogOptions()

const active = computed({
  get: () => dogs.currentDogId,
  set: (id: string) => {
    void dogs.select(id)
  },
})

function addDog(): void {
  void router.push({ path: '/mehr/hunde', query: { neu: '1' } })
}
</script>

<template>
  <AppHeader class="top-bar" :app-name="appName" :home-path="homePath" :home-label="homeLabel">
    <DogSwitcher v-model="active" :dogs="options" add-label="Hund hinzufügen" @add="addDog" />
  </AppHeader>
</template>

<style scoped>
@media (min-width: 960px) {
  .top-bar :deep(.app-header__brand) {
    visibility: hidden;
  }
}
</style>
