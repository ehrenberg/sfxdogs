<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToastStore } from '@/app/toastStore'
import { useDogsStore } from '@/features/hunde/store'
import BackBar from '@/ui/BackBar.vue'
import ChipGroup from '@/ui/ChipGroup.vue'
import EmptyState from '@/ui/EmptyState.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxToggle from '@/ui/SfxToggle.vue'
import DogScene from '../components/DogScene.vue'
import { lookTraits, optionsFor, randomLook, traitTitles, withTrait } from '../domain/look'
import type { Look, LookTrait } from '../domain/look'
import { seededRandom } from '../domain/random'
import { useCharacterStore } from '../store'

const route = useRoute()
const dogs = useDogsStore()
const character = useCharacterStore()
const toast = useToastStore()

const dogId = computed(() => {
  const wanted = route.params.id
  return typeof wanted === 'string' && wanted !== '' ? wanted : dogs.currentDogId
})
const dog = computed(() => dogs.dogs.find((candidate) => candidate.id === dogId.value))
const saved = computed(() => character.lookFor(dogId.value))
const draft = ref<Look>(saved.value)
const failed = ref(false)
const rolls = ref(0)

const shownTraits = computed(() =>
  lookTraits.filter((trait) => trait !== 'secondCoat' || draft.value.pattern !== 'plain'),
)

watch(saved, (look) => {
  draft.value = look
})

function choose(trait: LookTrait, chosen: readonly string[]): void {
  draft.value = withTrait(draft.value, trait, chosen[0] ?? '')
}

function roll(): void {
  rolls.value += 1
  draft.value = randomLook(
    seededRandom(`${dogId.value}${String(rolls.value)}${String(Date.now())}`),
  )
}

async function save(): Promise<void> {
  failed.value = false
  try {
    await character.save(dogId.value, draft.value)
    toast.show({ message: 'Aussehen gespeichert' })
  } catch {
    failed.value = true
  }
}
</script>

<template>
  <article class="aussehen">
    <BackBar to="/mehr/hunde" back-label="Zurück zu den Hunden" label="Hunde" />
    <template v-if="dog">
      <h1>So sieht {{ dog.name }} aus</h1>
      <div class="aussehen__preview">
        <DogScene :name="dog.name" :look="draft" view="portrait" :seed="dog.id" />
      </div>
      <SfxButton variant="soft" block @click="roll">Würfeln</SfxButton>
      <form class="aussehen__form" novalidate @submit.prevent="save">
        <ChipGroup
          v-for="trait in shownTraits"
          :key="trait"
          :model-value="[draft[trait]]"
          :options="optionsFor(trait)"
          :label="traitTitles[trait]"
          required
          @update:model-value="choose(trait, $event)"
        />
        <p v-if="failed" role="alert">
          Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.
        </p>
        <SfxButton variant="spark" main block type="submit">Aussehen speichern</SfxButton>
      </form>
      <SfxToggle
        :model-value="character.enabled"
        label="Auf der Startseite zeigen"
        description="Dein Hund spielt dann auf einer kleinen Wiese über dem Spazierweg. Du kannst das jederzeit wieder ausschalten."
        icon="hund"
        @update:model-value="character.setEnabled"
      />
    </template>
    <EmptyState v-else icon="hund" text="Diesen Hund gibt es hier nicht." plain />
  </article>
</template>

<style scoped>
.aussehen,
.aussehen__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.aussehen {
  --scene-portrait-height: min(26vh, 240px);
}

.aussehen__form :deep(.tag-chip),
.aussehen__form :deep(.sfx-button) {
  scroll-margin-top: calc(var(--scene-portrait-height) + var(--space-12) + var(--space-12));
}

.aussehen__preview {
  position: sticky;
  top: calc(var(--space-12) * -1);
  z-index: 1;
  margin-top: calc(var(--space-8) * -1);
  padding-top: var(--space-12);
  padding-bottom: var(--space-2);
  background: var(--sun);
}
</style>
