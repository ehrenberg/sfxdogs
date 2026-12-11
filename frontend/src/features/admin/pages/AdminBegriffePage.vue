<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { AdminTerm } from '@/data'
import { adminKindLabel, devicesText } from '@/features/lernen/domain/learningText'
import EmptyState from '@/ui/EmptyState.vue'
import SectionHeading from '@/ui/SectionHeading.vue'
import SfxBadge from '@/ui/SfxBadge.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxCard from '@/ui/SfxCard.vue'
import TextField from '@/ui/TextField.vue'
import AdminFrame from '../components/AdminFrame.vue'
import { splitTerms } from '../domain/adminText'
import { useAdminStore } from '../store'

type Attempt = (action: () => Promise<unknown>) => Promise<boolean>

const admin = useAdminStore()
const labels = ref<Record<string, string>>({})
const groups = computed(() => {
  const { open, approved } = splitTerms(admin.learning.terms)
  return [
    { title: 'Neu', terms: open, empty: 'Gerade kein neuer Begriff.' },
    { title: 'In der Auswahl für alle', terms: approved, empty: 'Noch nichts übernommen.' },
  ]
})

watch(
  () => admin.learning.terms,
  (terms) => {
    labels.value = Object.fromEntries(terms.map((term) => [term.id, term.label ?? term.text]))
  },
  { immediate: true },
)

async function saveLabel(
  term: AdminTerm,
  attempt: Attempt,
  report: (text: string) => void,
): Promise<void> {
  const label = (labels.value[term.id] ?? '').trim()
  if (label === '') {
    report('Ein Begriff braucht eine Schreibweise.')
    return
  }
  await attempt(() => admin.setTermLabel(term.id, label))
}
</script>

<template>
  <AdminFrame
    v-slot="{ attempt, report }"
    title="Begriffe"
    back-to="/admin"
    back-label="Admin"
    :load="admin.load"
  >
    <p class="admin-meta">
      {{ devicesText(admin.learning.contributors) }} helfen mit. Ein Begriff erscheint hier, sobald
      ihn ein Gerät sendet. Was du übernimmst, sehen alle als Vorschlag beim Anlegen.
    </p>
    <section v-for="group in groups" :key="group.title" class="admin-section">
      <SectionHeading :title="group.title" />
      <ul v-if="group.terms.length > 0" class="admin-list">
        <SfxCard v-for="term in group.terms" :key="term.id" as="li" class="admin-card">
          <p class="admin-meta">
            <SfxBadge tone="dusk">{{ adminKindLabel(term.kind) }}</SfxBadge>
            {{ devicesText(term.devices) }}
          </p>
          <form class="admin-card" novalidate @submit.prevent="saveLabel(term, attempt, report)">
            <TextField
              :model-value="labels[term.id] ?? ''"
              :label="`Schreibweise für ${term.text}`"
              @update:model-value="labels[term.id] = $event"
            />
            <SfxButton variant="ghost" type="submit">Schreibweise speichern</SfxButton>
          </form>
          <SfxButton
            variant="soft"
            @click="attempt(() => admin.setTermApproved(term.id, !term.approved))"
          >
            {{ term.approved ? 'Aus der Auswahl nehmen' : 'In die Auswahl übernehmen' }}
          </SfxButton>
        </SfxCard>
      </ul>
      <EmptyState v-else icon="funke" :text="group.empty" plain />
    </section>
  </AdminFrame>
</template>
