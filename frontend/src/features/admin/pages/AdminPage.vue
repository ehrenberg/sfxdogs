<script setup lang="ts">
import { ref, watch } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { formatDayAndTime } from '@/app/dates'
import { countText, kindLabel, parseOptions } from '@/features/feedback/domain/feedbackText'
import { errorText } from '@/features/konto/domain/accountText'
import { useAccountStore } from '@/features/konto/store'
import BackBar from '@/ui/BackBar.vue'
import EmptyState from '@/ui/EmptyState.vue'
import InfoBanner from '@/ui/InfoBanner.vue'
import SectionHeading from '@/ui/SectionHeading.vue'
import SfxBadge from '@/ui/SfxBadge.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxCard from '@/ui/SfxCard.vue'
import TextArea from '@/ui/TextArea.vue'
import TextField from '@/ui/TextField.vue'
import { adminKindLabel, devicesText } from '@/features/lernen/domain/learningText'
import { useAdminStore } from '../store'

const account = useAccountStore()
const admin = useAdminStore()
const message = ref('')
const questionText = ref('')
const optionsText = ref('')
const labels = ref<Record<string, string>>({})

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

watch(
  () => account.state.admin,
  (isAdmin) => {
    if (isAdmin) {
      void attempt(() => admin.load())
    }
  },
  { immediate: true },
)

watch(
  () => admin.learning.terms,
  (terms) => {
    labels.value = Object.fromEntries(terms.map((term) => [term.id, term.label ?? term.text]))
  },
  { immediate: true },
)

async function saveLabel(id: string): Promise<void> {
  const label = (labels.value[id] ?? '').trim()
  if (label === '') {
    message.value = 'Ein Begriff braucht eine Schreibweise.'
    return
  }
  await attempt(() => admin.setTermLabel(id, label))
}

async function createQuestion(): Promise<void> {
  const options = parseOptions(optionsText.value)
  if (questionText.value.trim() === '' || options.length < 2) {
    message.value = 'Eine Frage braucht einen Text und mindestens zwei Antworten.'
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
  <article class="pflege">
    <BackBar to="/mehr" label="Mehr" />
    <h1>Pflege</h1>

    <template v-if="account.state.admin">
      <section class="pflege__section">
        <SectionHeading title="Feedback" />
        <ul v-if="admin.feedback.length > 0" class="pflege__list">
          <SfxCard v-for="entry in admin.feedback" :key="entry.id" as="li" class="pflege__card">
            <p class="pflege__meta">
              <SfxBadge tone="dusk">{{ kindLabel(entry.kind) }}</SfxBadge>
              {{ when(entry.createdAt) }} · Version {{ entry.appVersion }}
            </p>
            <p class="pflege__text">{{ entry.message }}</p>
            <p v-if="entry.contact !== null">Antwort an {{ entry.contact }}</p>
            <SfxButton variant="text" @click="attempt(() => admin.deleteFeedback(entry.id))">
              Feedback löschen
            </SfxButton>
          </SfxCard>
        </ul>
        <EmptyState v-else icon="feedback" text="Noch kein Feedback." plain />
      </section>

      <section class="pflege__section">
        <SectionHeading title="Mini Fragen" />
        <ul v-if="admin.questions.length > 0" class="pflege__list">
          <SfxCard v-for="entry in admin.questions" :key="entry.id" as="li" class="pflege__card">
            <p class="pflege__meta">
              <SfxBadge v-if="entry.active" tone="calm">Aktiv</SfxBadge>
              {{ when(entry.createdAt) }}
            </p>
            <p class="pflege__text">{{ entry.text }}</p>
            <ul>
              <li v-for="(option, index) in entry.options" :key="option">
                {{ countText(option, entry.counts[index] ?? 0) }}
              </li>
            </ul>
            <SfxButton
              variant="soft"
              @click="attempt(() => admin.setActive(entry.id, !entry.active))"
            >
              {{ entry.active ? 'Zurückziehen' : 'Freischalten' }}
            </SfxButton>
            <SfxButton variant="text" @click="attempt(() => admin.deleteQuestion(entry.id))">
              Frage löschen
            </SfxButton>
          </SfxCard>
        </ul>
        <form class="pflege__card" novalidate @submit.prevent="createQuestion">
          <TextField v-model="questionText" label="Neue Frage" />
          <TextArea v-model="optionsText" label="Antworten, eine pro Zeile" :rows="4" />
          <SfxButton type="submit" block>Frage anlegen</SfxButton>
        </form>
      </section>

      <section class="pflege__section">
        <SectionHeading title="Lernen aus Eingaben" />
        <p class="pflege__meta">
          {{ devicesText(admin.learning.contributors) }} helfen mit. Begriffe erscheinen ab
          {{ admin.learning.visibleFrom }} Geräten.
        </p>
        <ul v-if="admin.learning.terms.length > 0" class="pflege__list">
          <SfxCard v-for="term in admin.learning.terms" :key="term.id" as="li" class="pflege__card">
            <p class="pflege__meta">
              <SfxBadge tone="dusk">{{ adminKindLabel(term.kind) }}</SfxBadge>
              <SfxBadge v-if="term.approved" tone="calm">Freigegeben</SfxBadge>
              {{ devicesText(term.devices) }}
            </p>
            <form class="pflege__label" novalidate @submit.prevent="saveLabel(term.id)">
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
              {{ term.approved ? 'Freigabe zurückziehen' : 'Begriff freigeben' }}
            </SfxButton>
          </SfxCard>
        </ul>
        <EmptyState v-else icon="funke" text="Noch kein Begriff über der Schwelle." plain />
      </section>
    </template>
    <template v-else>
      <InfoBanner>Dieser Bereich ist nur für die Pflege der App.</InfoBanner>
      <SfxButton v-if="account.status === 'signedOut'" block to="/mehr/konto">Zum Konto</SfxButton>
    </template>

    <div role="status">
      <InfoBanner v-if="message !== ''">{{ message }}</InfoBanner>
    </div>
  </article>
</template>

<style scoped>
.pflege,
.pflege__section,
.pflege__list,
.pflege__card,
.pflege__label {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.pflege {
  gap: var(--space-4);
}

.pflege__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  color: var(--muted);
  font-size: 0.875rem;
  font-weight: 700;
}

.pflege__text {
  font-weight: 700;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
</style>
