<script setup lang="ts">
import { ref, watch } from 'vue'
import { errorText } from '@/features/konto/domain/accountText'
import { useAccountStore } from '@/features/konto/store'
import BackBar from '@/ui/BackBar.vue'
import InfoBanner from '@/ui/InfoBanner.vue'
import SfxButton from '@/ui/SfxButton.vue'
import { adminOnlyText, adminSignInText } from '../domain/adminText'

const props = defineProps<{
  title: string
  backTo: string
  backLabel: string
  load: () => Promise<unknown>
}>()

const account = useAccountStore()
const message = ref('')

async function attempt(action: () => Promise<unknown>): Promise<boolean> {
  message.value = ''
  try {
    await action()
    return true
  } catch (error) {
    message.value = errorText(error)
    return false
  }
}

function report(text: string): void {
  message.value = text
}

watch(
  () => account.state.admin,
  (isAdmin) => {
    if (isAdmin) {
      void attempt(props.load)
    }
  },
  { immediate: true },
)
</script>

<template>
  <article class="admin-frame">
    <BackBar :to="backTo" :label="backLabel" />
    <h1>{{ title }}</h1>
    <slot v-if="account.state.admin" :attempt="attempt" :report="report" />
    <template v-else>
      <InfoBanner>{{ adminOnlyText }} {{ adminSignInText }}</InfoBanner>
      <SfxButton v-if="account.status === 'signedOut'" block to="/mehr/konto">Zum Konto</SfxButton>
    </template>
    <div role="status">
      <InfoBanner v-if="message !== ''">{{ message }}</InfoBanner>
    </div>
  </article>
</template>

<style scoped>
.admin-frame {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.admin-frame :deep(.admin-list),
.admin-frame :deep(.admin-card),
.admin-frame :deep(.admin-section) {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
  padding-left: 0;
}

.admin-frame :deep(.admin-meta) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  color: var(--muted);
  font-size: 0.875rem;
  font-weight: 700;
}

.admin-frame :deep(.admin-text) {
  font-weight: 700;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
</style>
