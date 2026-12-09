<script setup lang="ts">
import SfxButton from '@/ui/SfxButton.vue'
import SfxIcon from '@/ui/SfxIcon.vue'
import { useAppUpdate } from './useAppUpdate'

const { updateReady, applyUpdate, postpone } = useAppUpdate()
</script>

<template>
  <div class="update-prompt" role="status">
    <div v-if="updateReady" class="update-prompt__card">
      <p class="update-prompt__text">Neue Version bereit</p>
      <SfxButton variant="soft" @click="applyUpdate">Neu laden</SfxButton>
      <SfxButton variant="icon" aria-label="Später" @click="postpone">
        <SfxIcon name="kreuz" />
      </SfxButton>
    </div>
  </div>
</template>

<style scoped>
.update-prompt__card {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-3) var(--space-3) var(--space-4);
  border-radius: var(--radius-xl);
  background: var(--leash);
  box-shadow: var(--shadow-float);
  color: var(--on-dark);
}

.update-prompt__text {
  flex: 1;
  font-weight: 800;
}
</style>
