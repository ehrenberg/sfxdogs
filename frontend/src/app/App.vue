<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useAccountStore } from '@/features/konto/store'
import { useLearningStore } from '@/features/lernen/store'
import AppLayout from './AppLayout.vue'

const account = useAccountStore()
const learning = useLearningStore()
let stopAutoSync: (() => void) | undefined

onMounted(() => {
  stopAutoSync = account.startAutoSync()
  void learning.sendQuietly()
})

onUnmounted(() => {
  stopAutoSync?.()
})
</script>

<template>
  <AppLayout />
</template>
