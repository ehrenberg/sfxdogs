<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useAccountStore } from '@/features/konto/store'
import AppLayout from './AppLayout.vue'

const account = useAccountStore()
let stopAutoSync: (() => void) | undefined

onMounted(() => {
  stopAutoSync = account.startAutoSync()
})

onUnmounted(() => {
  stopAutoSync?.()
})
</script>

<template>
  <AppLayout />
</template>
