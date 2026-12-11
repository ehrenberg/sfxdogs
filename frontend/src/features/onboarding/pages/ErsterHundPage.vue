<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { requestPersistentStorage } from '@/data'
import DogForm from '@/features/hunde/components/DogForm.vue'
import type { PreparedPhoto } from '@/features/hunde/domain/photo'
import { useDogsStore } from '@/features/hunde/store'
import { onboardingDescription } from '@/features/lernen/domain/learningText'
import { useLearningStore } from '@/features/lernen/store'
import type { DogDraft } from '@/features/hunde/store'
import { useTopicsStore } from '@/features/themen/store'
import BackBar from '@/ui/BackBar.vue'
import ChipGroup from '@/ui/ChipGroup.vue'
import ProgressDots from '@/ui/ProgressDots.vue'
import SfxToggle from '@/ui/SfxToggle.vue'

const starterTopics = [
  'Hunde',
  'Menschen',
  'Radfahrer',
  'Jogger',
  'Geräusche',
  'Geschäfte',
  'Tierarzt',
  'Bahn und Bus',
  'Futter verteidigen',
  'Liegeplatz',
].map((title) => ({ value: title, label: title }))

const dogs = useDogsStore()
const topics = useTopicsStore()
const learning = useLearningStore()
const helpLearning = ref(true)
const router = useRouter()
const chosenTopics = ref<string[]>([])
const failed = ref(false)

async function save(draft: DogDraft, photo: PreparedPhoto | undefined): Promise<void> {
  failed.value = false
  try {
    const dog = await dogs.add(draft, photo)
    for (const title of chosenTopics.value) {
      await topics.add(title, dog.id)
    }
    await learning.choose(helpLearning.value)
    void requestPersistentStorage()
    await router.push('/')
  } catch {
    failed.value = true
  }
}
</script>

<template>
  <article class="erster-hund">
    <BackBar to="/willkommen">
      <ProgressDots :current="2" :total="2" />
    </BackBar>
    <h1>Wer läuft mit dir?</h1>
    <DogForm submit-label="Weiter" @save="save">
      <ChipGroup
        v-model="chosenTopics"
        :options="starterTopics"
        label="Was ist gerade schwer für euch?"
        hint="Daraus machen wir deine ersten Themen. Du kannst alles später ändern."
        multiple
      />
      <SfxToggle
        v-model="helpLearning"
        label="Beim Lernen helfen"
        :description="onboardingDescription"
        icon="funke"
      />
      <p v-if="failed" class="erster-hund__error" role="alert">
        Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.
      </p>
    </DogForm>
  </article>
</template>

<style scoped>
.erster-hund {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.erster-hund__error {
  font-weight: 700;
}
</style>
