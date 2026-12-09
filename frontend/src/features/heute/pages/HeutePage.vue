<script setup lang="ts">
import PageFrame from '@/app/PageFrame.vue'
import EmptyState from '@/ui/EmptyState.vue'
</script>

<template>
  <PageFrame title="Hallo SFX Dogs" lead="Schön, dass du da bist.">
    <EmptyState icon="pfote" text="Hier steht bald, was heute gut geklappt hat." />
  </PageFrame>
</template>
