<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { formatDay } from '@/app/dates'
import { useToastStore } from '@/app/toastStore'
import type { NoteColor } from '@/data'
import { useDiaryStore } from '@/features/heute/store'
import BackBar from '@/ui/BackBar.vue'
import ChipGroup from '@/ui/ChipGroup.vue'
import DateField from '@/ui/DateField.vue'
import MilestoneNote from '@/ui/MilestoneNote.vue'
import NoteColorPicker from '@/ui/NoteColorPicker.vue'
import SfxButton from '@/ui/SfxButton.vue'
import TextField from '@/ui/TextField.vue'
import { categoryOptions } from '../domain/firstTimeText'

const diary = useDiaryStore()
const toast = useToastStore()
const route = useRoute()
const router = useRouter()

const firstTimeId = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''))
const editing = computed(() => firstTimeId.value !== '')

const title = ref('')
const happenedOn = ref(diary.todayDate)
const category = ref<string[]>(['training'])
const noteColor = ref<NoteColor>('yellow')
const titleError = ref('')
const dateError = ref('')
const failed = ref(false)

const chosenCategory = computed(
  () => categoryOptions.find((option) => option.value === category.value[0])?.value ?? 'training',
)
const previewDate = computed(() =>
  /^\d{4}-\d{2}-\d{2}$/.test(happenedOn.value) ? formatDay(happenedOn.value, diary.today) : '',
)

onMounted(async () => {
  if (!editing.value) {
    return
  }
  const entry = await diary.firstTimeById(firstTimeId.value)
  if (!entry) {
    await router.replace('/erste-male')
    return
  }
  title.value = entry.title
  happenedOn.value = entry.happenedOn
  category.value = [entry.category]
  noteColor.value = entry.noteColor
})

async function save(): Promise<void> {
  const trimmed = title.value.trim()
  const validDate = previewDate.value !== '' && happenedOn.value <= diary.todayDate
  titleError.value = trimmed === '' ? 'Schreib kurz auf, was zum ersten Mal geklappt hat.' : ''
  dateError.value = validDate ? '' : 'Wähle einen Tag bis heute.'
  if (trimmed === '' || !validDate) {
    return
  }
  const draft = {
    title: trimmed.slice(0, 200),
    happenedOn: happenedOn.value,
    category: chosenCategory.value,
    noteColor: noteColor.value,
  }
  failed.value = false
  try {
    if (editing.value) {
      await diary.changeFirstTime(firstTimeId.value, draft)
      toast.show({ message: 'Gespeichert' })
    } else {
      const id = await diary.addFirstTime(draft)
      toast.show({
        message: 'Neuer Zettel an der Wand',
        undo: () => diary.removeFirstTime(id),
      })
    }
    await router.push('/erste-male')
  } catch {
    failed.value = true
  }
}

async function remove(): Promise<void> {
  const id = firstTimeId.value
  await diary.removeFirstTime(id)
  toast.show({ message: 'Zettel abgenommen', undo: () => diary.restoreFirstTime(id) })
  await router.push('/erste-male')
}
</script>

<template>
  <article class="erstes-mal">
    <BackBar to="/erste-male" back-label="Schließen" icon="kreuz" />
    <h1>{{ editing ? 'Erstes Mal bearbeiten' : 'Neues erstes Mal' }}</h1>
    <div class="erstes-mal__preview" aria-hidden="true">
      <MilestoneNote
        :text="title === '' ? 'Dein erstes Mal' : title"
        :date="previewDate"
        :color="noteColor"
        :rotation="-2"
      />
    </div>
    <form class="erstes-mal__form" novalidate @submit.prevent="save">
      <TextField
        v-model="title"
        label="Was war zum ersten Mal?"
        hint="Zum Beispiel: Am Nachbarhund vorbei, ohne zu bellen."
        :error="titleError"
        required
      />
      <DateField
        v-model="happenedOn"
        label="Wann"
        :max="diary.todayDate"
        :error="dateError"
        required
      />
      <ChipGroup v-model="category" :options="categoryOptions" label="Bereich" required />
      <NoteColorPicker v-model="noteColor" label="Zettelfarbe" />
      <p v-if="failed" role="alert">
        Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.
      </p>
      <SfxButton type="submit" main block>
        {{ editing ? 'Speichern' : 'An die Wand hängen' }}
      </SfxButton>
      <SfxButton v-if="editing" variant="text" block @click="remove">Zettel abnehmen</SfxButton>
    </form>
  </article>
</template>

<style scoped>
.erstes-mal,
.erstes-mal__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.erstes-mal__preview {
  align-self: center;
  width: min(100%, 14rem);
  padding: var(--space-2) 0;
}
</style>
