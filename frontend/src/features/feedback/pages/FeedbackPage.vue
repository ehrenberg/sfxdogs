<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { feedbackKinds } from '@/data'
import type { FeedbackKind } from '@/data'
import { errorText } from '@/features/konto/domain/accountText'
import BackBar from '@/ui/BackBar.vue'
import ChoiceCard from '@/ui/ChoiceCard.vue'
import ChoiceGroup from '@/ui/ChoiceGroup.vue'
import InfoBanner from '@/ui/InfoBanner.vue'
import SectionHeading from '@/ui/SectionHeading.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxCard from '@/ui/SfxCard.vue'
import SfxToggle from '@/ui/SfxToggle.vue'
import TextArea from '@/ui/TextArea.vue'
import TextField from '@/ui/TextField.vue'
import SurveyCard from '../components/SurveyCard.vue'
import { kindLabels, previewRows } from '../domain/feedbackText'
import { useFeedbackStore } from '../store'

const feedback = useFeedbackStore()
const kind = ref<FeedbackKind>('idea')
const text = ref('')
const contact = ref('')
const trap = ref('')
const message = ref('')
const sent = ref(false)

const draft = computed(() => ({ kind: kind.value, message: text.value, contact: contact.value }))
const preview = computed(() => previewRows(feedback.payload(draft.value)))

onMounted(() => {
  void feedback.loadQuestion(true)
})

async function send(): Promise<void> {
  sent.value = false
  message.value = ''
  if (text.value.trim() === '') {
    message.value = 'Schreib erst ein paar Worte.'
    return
  }
  try {
    await feedback.send(draft.value, trap.value)
    sent.value = true
    text.value = ''
  } catch (error) {
    message.value = errorText(error)
  }
}
</script>

<template>
  <article class="feedback">
    <BackBar to="/mehr" label="Mehr" />
    <h1>Feedback</h1>
    <p>Was fehlt dir, was hakt, was tut gut? Schreib es uns. Wir lesen alles.</p>

    <form class="feedback__form" novalidate @submit.prevent="send">
      <ChoiceGroup legend="Worum geht es?">
        <ChoiceCard
          v-for="option in feedbackKinds"
          :key="option"
          v-model="kind"
          :value="option"
          name="feedback-kind"
          :title="kindLabels[option]"
          plain
        />
      </ChoiceGroup>
      <TextArea v-model="text" label="Deine Nachricht" :rows="5" />
      <TextField
        v-model="contact"
        label="Mailadresse für eine Antwort"
        hint="Freiwillig. Nur, wenn du eine Antwort möchtest."
        type="email"
        inputmode="email"
        autocomplete="email"
      />
      <input
        v-model="trap"
        class="visually-hidden"
        type="text"
        name="website"
        tabindex="-1"
        autocomplete="off"
        aria-hidden="true"
      />

      <SfxCard class="feedback__preview" tone="dusk-soft" as="div">
        <h2>Das wird gesendet</h2>
        <dl>
          <div v-for="row in preview" :key="row.label" class="feedback__row">
            <dt>{{ row.label }}</dt>
            <dd>{{ row.value }}</dd>
          </div>
        </dl>
        <p>Sonst nichts. Kein Name, keine Kennung, keine Einträge.</p>
      </SfxCard>

      <SfxButton type="submit" block>Feedback senden</SfxButton>
    </form>

    <div role="status">
      <InfoBanner v-if="sent" title="Danke dir" icon="haken"
        >Dein Feedback ist angekommen.</InfoBanner
      >
      <InfoBanner v-else-if="message !== ''">{{ message }}</InfoBanner>
    </div>

    <section class="feedback__section">
      <SectionHeading title="Mini Fragen" />
      <SfxToggle
        :model-value="feedback.surveyEnabled"
        label="Mini Fragen anzeigen"
        description="Ab und zu eine kurze Frage zur App. Solange das aus ist, fragt die App nicht beim Server nach. Wenn du antwortest, senden wir nur deine Auswahl."
        @update:model-value="feedback.setSurveyEnabled"
      />
      <SurveyCard />
    </section>
  </article>
</template>

<style scoped>
.feedback,
.feedback__form,
.feedback__preview,
.feedback__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.feedback {
  gap: var(--space-4);
}

.feedback__preview h2 {
  font-size: 1.125rem;
}

.feedback__row {
  display: flex;
  gap: var(--space-2);
}

.feedback__row dt {
  flex: none;
  font-weight: 800;
}

.feedback__row dd {
  min-width: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
</style>
