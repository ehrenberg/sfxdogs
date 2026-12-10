<script setup lang="ts">
import { ref } from 'vue'
import { errorText } from '@/features/konto/domain/accountText'
import SfxButton from '@/ui/SfxButton.vue'
import SfxCard from '@/ui/SfxCard.vue'
import { useFeedbackStore } from '../store'

const feedback = useFeedbackStore()
const message = ref('')

async function answer(option: number): Promise<void> {
  message.value = ''
  try {
    await feedback.answer(option)
  } catch (error) {
    message.value = errorText(error)
  }
}
</script>

<template>
  <div role="status">
    <SfxCard v-if="feedback.question" class="survey" tone="dusk-soft" as="div">
      <p class="survey__eyebrow">Kurze Frage</p>
      <p class="survey__text">{{ feedback.question.text }}</p>
      <div class="survey__options">
        <SfxButton
          v-for="(option, index) in feedback.question.options"
          :key="option"
          variant="ghost"
          block
          @click="answer(index)"
        >
          {{ option }}
        </SfxButton>
      </div>
      <p v-if="message !== ''">{{ message }}</p>
      <p class="survey__note">Gesendet wird nur deine Auswahl.</p>
      <SfxButton variant="text" block @click="feedback.dismiss">Nicht jetzt</SfxButton>
    </SfxCard>
    <p v-else-if="feedback.thanked" class="survey__thanks">Danke für deine Antwort.</p>
  </div>
</template>

<style scoped>
.survey,
.survey__options {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.survey__eyebrow,
.survey__note {
  font-size: 0.875rem;
  font-weight: 700;
}

.survey__text {
  font-size: 1.125rem;
  font-weight: 800;
}

.survey__thanks {
  font-weight: 700;
  text-align: center;
}
</style>
