<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToastStore } from '@/app/toastStore'
import { useTopicsStore } from '@/features/themen/store'
import BackBar from '@/ui/BackBar.vue'
import CheckRow from '@/ui/CheckRow.vue'
import ChipGroup from '@/ui/ChipGroup.vue'
import NumberStepper from '@/ui/NumberStepper.vue'
import SfxButton from '@/ui/SfxButton.vue'
import TextArea from '@/ui/TextArea.vue'
import TextField from '@/ui/TextField.vue'
import { recentSnacks } from '../domain/momentText'
import { useDiaryStore } from '../store'

const diary = useDiaryStore()
const topics = useTopicsStore()
const toast = useToastStore()
const route = useRoute()
const router = useRouter()

const momentId = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''))
const editing = computed(() => momentId.value !== '')

const text = ref('')
const topic = ref<string[]>([])
const distance = ref<number | null>(null)
const snack = ref('')
const firstTime = ref(false)
const textError = ref('')
const failed = ref(false)
const addingTopic = ref(false)
const newTopic = ref('')

const topicOptions = computed(() =>
  topics.topics.map((entry) => ({ value: entry.id, label: entry.title })),
)
const snackOptions = computed(() =>
  recentSnacks(diary.moments).map((name) => ({ value: name, label: name })),
)
const chosenSnack = computed({
  get: () => (snack.value === '' ? [] : [snack.value]),
  set: (chosen: string[]) => {
    snack.value = chosen[0] ?? ''
  },
})

onMounted(async () => {
  if (!editing.value) {
    return
  }
  const moment = await diary.momentById(momentId.value)
  if (!moment) {
    await router.replace('/')
    return
  }
  text.value = moment.text
  topic.value = moment.topicId === null ? [] : [moment.topicId]
  distance.value = moment.distanceMeters
  snack.value = moment.snack ?? ''
})

async function addTopic(): Promise<void> {
  const title = newTopic.value.trim()
  if (title !== '') {
    const created = await topics.add(title)
    topic.value = [created.id]
  }
  newTopic.value = ''
  addingTopic.value = false
}

async function save(): Promise<void> {
  const trimmed = text.value.trim()
  textError.value = trimmed === '' ? 'Schreib kurz auf, was gut war. Ein Satz reicht.' : ''
  if (trimmed === '') {
    return
  }
  const draft = {
    text: trimmed.slice(0, 2000),
    topicId: topic.value[0] ?? null,
    distanceMeters: distance.value,
    snack: snack.value.trim() === '' ? null : snack.value.trim().slice(0, 80),
  }
  failed.value = false
  try {
    if (editing.value) {
      await diary.changeMoment(momentId.value, draft)
      toast.show({ message: 'Gespeichert' })
    } else {
      const moment = await diary.addMoment(draft, firstTime.value)
      toast.show({
        message: firstTime.value ? 'Neuer Zettel an der Wand' : 'Gut gemacht. Gespeichert.',
        undo: () => diary.removeMoment(moment.id),
      })
    }
    await router.push('/')
  } catch {
    failed.value = true
  }
}

async function remove(): Promise<void> {
  const id = momentId.value
  await diary.removeMoment(id)
  toast.show({ message: 'Eintrag gelöscht', undo: () => diary.restoreMoment(id) })
  await router.push('/')
}
</script>

<template>
  <article class="eintrag">
    <BackBar to="/" back-label="Schließen" icon="kreuz" />
    <h1>{{ editing ? 'Eintrag bearbeiten' : 'Gut geklappt' }}</h1>
    <form class="eintrag__form" novalidate @submit.prevent="save">
      <TextArea
        v-model="text"
        label="Was hat gut geklappt?"
        hint="Zum Beispiel: Nachbarhund am Zaun. Geschaut und weitergegangen."
        :error="textError"
        required
      />
      <ChipGroup
        v-model="topic"
        :options="topicOptions"
        label="Thema"
        add-label="Neu"
        @add="addingTopic = true"
      />
      <div v-if="addingTopic" class="eintrag__new-topic">
        <TextField v-model="newTopic" label="Neues Thema" hint="Zum Beispiel Jogger." />
        <SfxButton variant="soft" @click="addTopic">Thema anlegen</SfxButton>
      </div>
      <NumberStepper
        v-model="distance"
        label="Abstand zum Auslöser"
        unit="m"
        :max="9999"
        decrease-label="Abstand verringern"
        increase-label="Abstand vergrößern"
      />
      <TextField v-model="snack" label="Snack" />
      <ChipGroup
        v-if="snackOptions.length > 0"
        v-model="chosenSnack"
        :options="snackOptions"
        label="Zuletzt genutzte Snacks"
        label-hidden
      />
      <CheckRow
        v-if="!editing"
        v-model="firstTime"
        label="Das war ein erstes Mal"
        icon="erste-male"
      />
      <p v-if="failed" role="alert">
        Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.
      </p>
      <SfxButton variant="spark" type="submit" main block>Speichern</SfxButton>
      <SfxButton v-if="editing" variant="text" block @click="remove">Eintrag löschen</SfxButton>
    </form>
  </article>
</template>

<style scoped>
.eintrag,
.eintrag__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.eintrag__new-topic {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}
</style>
