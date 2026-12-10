<script setup lang="ts">
import EmptyState from '@/ui/EmptyState.vue'
import SfxButton from '@/ui/SfxButton.vue'

function reload(): void {
  window.location.reload()
}
</script>

<template>
  <main class="start-failed">
    <h1 class="visually-hidden">SFX Dogs</h1>
    <EmptyState
      icon="info"
      icon-tone="card"
      title="Der Speicher ist gerade nicht erreichbar"
      text="SFX Dogs legt alles auf deinem Gerät ab. Im privaten Modus oder bei vollem Speicher geht das nicht. Deine bisherigen Daten sind noch da."
    >
      <SfxButton @click="reload">Nochmal versuchen</SfxButton>
    </EmptyState>
  </main>
</template>

<style scoped>
.start-failed {
  max-width: 480px;
  margin: 0 auto;
  padding: var(--space-12) var(--space-4);
}
</style>
