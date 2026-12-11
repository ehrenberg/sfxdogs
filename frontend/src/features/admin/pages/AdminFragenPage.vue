<script setup lang="ts">
import { ref } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { formatDayAndTime } from '@/app/dates'
import { countText, parseOptions } from '@/features/feedback/domain/feedbackText'
import SfxBadge from '@/ui/SfxBadge.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxCard from '@/ui/SfxCard.vue'
import TextArea from '@/ui/TextArea.vue'
import TextField from '@/ui/TextField.vue'
import AdminFrame from '../components/AdminFrame.vue'
import { useAdminStore } from '../store'

type Attempt = (action: () => Promise<unknown>) => Promise<boolean>

const admin = useAdminStore()
const questionText = ref('')
const optionsText = ref('')

async function createQuestion(attempt: Attempt, report: (text: string) => void): Promise<void> {
  const options = parseOptions(optionsText.value)
  if (questionText.value.trim() === '' || options.length < 2) {
    report('Eine Frage braucht einen Text und mindestens zwei Antworten.')
    return
  }
  if (await attempt(() => admin.createQuestion(questionText.value.trim(), options))) {
    questionText.value = ''
    optionsText.value = ''
  }
}

function when(timestamp: string): string {
  return formatDayAndTime(timestamp, dataLayer().clock())
}
</script>

<template>
  <AdminFrame
    v-slot="{ attempt, report }"
    title="Mini Fragen"
    back-to="/admin"
    back-label="Admin"
    :load="admin.load"
  >
    <ul v-if="admin.questions.length > 0" class="admin-list">
      <SfxCard v-for="entry in admin.questions" :key="entry.id" as="li" class="admin-card">
        <p class="admin-meta">
          <SfxBadge v-if="entry.active" tone="calm">Aktiv</SfxBadge>
          {{ when(entry.createdAt) }}
        </p>
        <p class="admin-text">{{ entry.text }}</p>
        <ul>
          <li v-for="(option, index) in entry.options" :key="option">
            {{ countText(option, entry.counts[index] ?? 0) }}
          </li>
        </ul>
        <SfxButton variant="soft" @click="attempt(() => admin.setActive(entry.id, !entry.active))">
          {{ entry.active ? 'Zurückziehen' : 'Freischalten' }}
        </SfxButton>
        <SfxButton variant="text" @click="attempt(() => admin.deleteQuestion(entry.id))">
          Frage löschen
        </SfxButton>
      </SfxCard>
    </ul>
    <form class="admin-card" novalidate @submit.prevent="createQuestion(attempt, report)">
      <TextField v-model="questionText" label="Neue Frage" />
      <TextArea v-model="optionsText" label="Antworten, eine pro Zeile" :rows="4" />
      <SfxButton type="submit" block>Frage anlegen</SfxButton>
    </form>
  </AdminFrame>
</template>
