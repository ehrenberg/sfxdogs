<script setup lang="ts">
import { dataLayer } from '@/app/dataLayer'
import { formatDayAndTime } from '@/app/dates'
import { kindLabel } from '@/features/feedback/domain/feedbackText'
import EmptyState from '@/ui/EmptyState.vue'
import SfxBadge from '@/ui/SfxBadge.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxCard from '@/ui/SfxCard.vue'
import AdminFrame from '../components/AdminFrame.vue'
import { useAdminStore } from '../store'

const admin = useAdminStore()

function when(timestamp: string): string {
  return formatDayAndTime(timestamp, dataLayer().clock())
}
</script>

<template>
  <AdminFrame
    v-slot="{ attempt }"
    title="Feedback"
    back-to="/admin"
    back-label="Admin"
    :load="admin.load"
  >
    <ul v-if="admin.feedback.length > 0" class="admin-list">
      <SfxCard v-for="entry in admin.feedback" :key="entry.id" as="li" class="admin-card">
        <p class="admin-meta">
          <SfxBadge tone="dusk">{{ kindLabel(entry.kind) }}</SfxBadge>
          {{ when(entry.createdAt) }} · Version {{ entry.appVersion }}
        </p>
        <p class="admin-text">{{ entry.message }}</p>
        <p v-if="entry.contact !== null">Antwort an {{ entry.contact }}</p>
        <SfxButton variant="text" @click="attempt(() => admin.deleteFeedback(entry.id))">
          Feedback löschen
        </SfxButton>
      </SfxCard>
    </ul>
    <EmptyState v-else icon="feedback" text="Noch kein Feedback." plain />
  </AdminFrame>
</template>
