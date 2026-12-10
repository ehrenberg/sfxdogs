<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { dataLayer } from '@/app/dataLayer'
import { useToastStore } from '@/app/toastStore'
import type { Method, Moment } from '@/data'
import TermSuggestions from '@/features/lernen/components/TermSuggestions.vue'
import BackBar from '@/ui/BackBar.vue'
import ChipGroup from '@/ui/ChipGroup.vue'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import HighlightCard from '@/ui/HighlightCard.vue'
import ListGroup from '@/ui/ListGroup.vue'
import ListRow from '@/ui/ListRow.vue'
import SectionHeading from '@/ui/SectionHeading.vue'
import SfxBadge from '@/ui/SfxBadge.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxIcon from '@/ui/SfxIcon.vue'
import SfxSheet from '@/ui/SfxSheet.vue'
import SfxToggle from '@/ui/SfxToggle.vue'
import TextField from '@/ui/TextField.vue'
import { displayLink, isLink } from '../domain/sharedLink'
import {
  activeTasksText,
  distanceComparison,
  methodStatusLabels,
  methodStatusOf,
  methodStatusOptions,
  methodSubtitle,
  placeLabels,
  placeOf,
  placeOptions,
  topicStatusOf,
  topicStatusOptions,
} from '../domain/topicText'
import { useTopicsStore } from '../store'

const store = useTopicsStore()
const toast = useToastStore()
const route = useRoute()
const router = useRouter()

const topicId = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''))
const topic = computed(() => store.topics.find((entry) => entry.id === topicId.value))
const methods = computed(() => store.methods.filter((method) => method.topicId === topicId.value))
const tasks = computed(() => store.tasks.filter((task) => task.topicId === topicId.value))
const moments = ref<Moment[]>([])
const comparison = computed(() => distanceComparison(moments.value, dataLayer().clock()))

const methodSheetOpen = ref(false)
const editingMethod = ref<Method>()
const methodTitle = ref('')
const methodSource = ref('')
const methodLink = ref('')
const methodStatus = ref<string[]>(['wantToTry'])
const methodTitleError = ref('')
const methodLinkError = ref('')

const topicSheetOpen = ref(false)
const topicTitle = ref('')
const topicPlace = ref<string[]>([])
const topicTitleError = ref('')
const confirmOpen = ref(false)

const taskTitle = ref('')
const taskHint = ref('')
const failed = ref(false)

onMounted(async () => {
  if (!(await store.topicExists(topicId.value))) {
    await router.replace('/themen')
    return
  }
  moments.value = await store.momentsOf(topicId.value)
})

async function setStatus(chosen: string[]): Promise<void> {
  const status = topicStatusOf(chosen[0])
  if (status !== undefined && topic.value && status !== topic.value.status) {
    await store.setStatus(topic.value.id, status)
  }
}

function openMethod(method?: Method): void {
  editingMethod.value = method
  methodTitle.value = method?.title ?? ''
  methodSource.value = method?.source ?? ''
  methodLink.value = method?.url ?? ''
  methodStatus.value = [method?.status ?? 'wantToTry']
  methodTitleError.value = ''
  methodLinkError.value = ''
  failed.value = false
  methodSheetOpen.value = true
}

async function saveMethod(): Promise<void> {
  const title = methodTitle.value.trim()
  const link = methodLink.value.trim()
  methodTitleError.value = title === '' ? 'Gib der Methode einen Namen.' : ''
  methodLinkError.value =
    link === '' || isLink(link) ? '' : 'Ein Link beginnt mit https:// und hat keine Leerzeichen.'
  if (methodTitleError.value !== '' || methodLinkError.value !== '') {
    return
  }
  const draft = {
    title: title.slice(0, 200),
    source: methodSource.value.trim() === '' ? null : methodSource.value.trim().slice(0, 120),
    url: link === '' ? null : link,
    status: methodStatusOf(methodStatus.value[0]),
  }
  failed.value = false
  try {
    if (editingMethod.value) {
      await store.changeMethod(editingMethod.value.id, draft)
    } else {
      await store.addMethod(topicId.value, draft)
    }
    methodSheetOpen.value = false
    toast.show({ message: 'Gespeichert' })
  } catch {
    failed.value = true
  }
}

async function removeMethod(): Promise<void> {
  const method = editingMethod.value
  if (!method) {
    return
  }
  await store.removeMethod(method.id)
  methodSheetOpen.value = false
  toast.show({ message: 'Methode gelöscht', undo: () => store.restoreMethod(method.id) })
}

async function addTask(): Promise<void> {
  const title = taskTitle.value.trim()
  if (title === '') {
    taskHint.value = 'Schreib kurz auf, was ihr üben wollt.'
    return
  }
  const task = await store.addTask(topicId.value, title)
  taskTitle.value = ''
  taskHint.value = task.active
    ? ''
    : 'Drei Aufgaben sind genug für ein Gassi. Die neue wartet, bis du eine andere pausierst.'
}

async function setTaskActive(id: string, active: boolean): Promise<void> {
  taskHint.value = ''
  try {
    await store.setTaskActive(id, active)
  } catch {
    taskHint.value = 'Drei Aufgaben sind genug für ein Gassi. Pausiere erst eine andere.'
  }
}

async function removeTask(id: string): Promise<void> {
  await store.removeTask(id)
  toast.show({ message: 'Aufgabe gelöscht', undo: () => store.restoreTask(id) })
}

function openTopic(): void {
  topicTitle.value = topic.value?.title ?? ''
  topicPlace.value = topic.value?.place ? [topic.value.place] : []
  topicTitleError.value = ''
  topicSheetOpen.value = true
}

async function saveTopic(): Promise<void> {
  topicTitleError.value =
    topicTitle.value.trim() === '' ? 'Gib dem Thema einen Namen. Ein Wort reicht.' : ''
  if (topicTitleError.value !== '') {
    return
  }
  await store.change(topicId.value, {
    title: topicTitle.value,
    place: placeOf(topicPlace.value[0]),
  })
  topicSheetOpen.value = false
  toast.show({ message: 'Gespeichert' })
}

async function removeTopic(): Promise<void> {
  const id = topicId.value
  await router.push('/themen')
  await store.remove(id)
  toast.show({ message: 'Thema gelöscht', undo: () => store.restore(id) })
}
</script>

<template>
  <article v-if="topic" class="thema">
    <BackBar to="/themen" label="Themen" />
    <div>
      <p v-if="topic.place !== null" class="thema__place">{{ placeLabels[topic.place] }}</p>
      <h1>{{ topic.title }}</h1>
    </div>
    <ChipGroup
      :model-value="[topic.status]"
      :options="topicStatusOptions"
      label="Stand"
      label-hidden
      required
      @update:model-value="setStatus"
    />

    <HighlightCard
      v-if="comparison !== ''"
      eyebrow="Damals gegen heute"
      :text="comparison"
      icon="fortschritt"
    />

    <section class="thema__section">
      <SectionHeading title="Methoden" />
      <ListGroup v-if="methods.length > 0">
        <ListRow
          v-for="method in methods"
          :key="method.id"
          :title="method.title"
          :subtitle="methodSubtitle(method)"
          icon="methode"
          @click="openMethod(method)"
        >
          <template #trailing>
            <SfxBadge :tone="method.status === 'helps' ? 'dusk' : 'calm'">
              {{ methodStatusLabels[method.status] }}
            </SfxBadge>
          </template>
        </ListRow>
      </ListGroup>
      <p v-else class="thema__muted">
        Noch keine Methode. Was hat dir jemand empfohlen, was willst du probieren?
      </p>
      <p v-if="methods.some((method) => method.status === 'doesNotFit')" class="thema__muted">
        „Passt nicht“ ist auch ein Ergebnis. Es spart euch Zeit.
      </p>
      <SfxButton variant="soft" block @click="openMethod()">Methode hinzufügen</SfxButton>
    </section>

    <section class="thema__section">
      <SectionHeading title="Aufgaben im Schnellcheck" />
      <p class="thema__muted">{{ activeTasksText(store.activeTaskCount) }}</p>
      <ul v-if="tasks.length > 0" class="thema__tasks">
        <li v-for="task in tasks" :key="task.id" class="thema__task">
          <SfxToggle
            class="thema__toggle"
            :model-value="task.active"
            :label="task.title"
            :description="task.active ? 'im Schnellcheck' : 'pausiert'"
            @update:model-value="setTaskActive(task.id, $event)"
          />
          <button
            class="thema__remove"
            type="button"
            :aria-label="`Aufgabe löschen: ${task.title}`"
            @click="removeTask(task.id)"
          >
            <SfxIcon name="papierkorb" :size="20" />
          </button>
        </li>
      </ul>
      <form class="thema__task-form" novalidate @submit.prevent="addTask">
        <TextField
          v-model="taskTitle"
          label="Neue Aufgabe"
          hint="Zum Beispiel: Blickkontakt auf Signal, fünfmal pro Runde."
        />
        <SfxButton variant="soft" type="submit">Aufgabe anlegen</SfxButton>
      </form>
      <p class="thema__muted" role="status">{{ taskHint }}</p>
    </section>

    <div class="thema__actions">
      <SfxButton variant="ghost" block @click="openTopic">Thema bearbeiten</SfxButton>
      <SfxButton variant="text" block @click="confirmOpen = true">Thema löschen</SfxButton>
    </div>

    <SfxSheet
      v-model:open="methodSheetOpen"
      :title="editingMethod ? 'Methode bearbeiten' : 'Neue Methode'"
    >
      <form id="methode-formular" class="thema__form" novalidate @submit.prevent="saveMethod">
        <TextField v-model="methodTitle" label="Methode" :error="methodTitleError" required />
        <TermSuggestions
          kind="method"
          :query="methodTitle"
          :taken="methods.map((method) => method.title)"
          @pick="methodTitle = $event"
        />
        <TextField
          v-model="methodSource"
          label="Von wem oder woher"
          hint="Zum Beispiel deine Trainerin oder ein Video."
        />
        <TextField
          v-model="methodLink"
          label="Link"
          type="url"
          inputmode="url"
          hint="Wenn du magst. Wir laden nichts aus dem Netz nach."
          :error="methodLinkError"
        />
        <p v-if="editingMethod?.url" class="thema__muted">
          <a :href="editingMethod.url" rel="noopener noreferrer" target="_blank">
            {{ displayLink(editingMethod.url) }} öffnen
          </a>
        </p>
        <ChipGroup
          v-model="methodStatus"
          :options="methodStatusOptions"
          label="Wie läuft es?"
          required
        />
        <p v-if="failed" role="alert">
          Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.
        </p>
      </form>
      <template #footer>
        <SfxButton variant="spark" main block type="submit" form="methode-formular">
          Methode speichern
        </SfxButton>
        <SfxButton v-if="editingMethod" variant="text" block @click="removeMethod">
          Methode löschen
        </SfxButton>
      </template>
    </SfxSheet>

    <SfxSheet v-model:open="topicSheetOpen" title="Thema bearbeiten">
      <form id="thema-formular" class="thema__form" novalidate @submit.prevent="saveTopic">
        <TextField v-model="topicTitle" label="Was übt ihr?" :error="topicTitleError" required />
        <ChipGroup v-model="topicPlace" :options="placeOptions" label="Wo" hint="Wenn du magst" />
      </form>
      <template #footer>
        <SfxButton variant="spark" main block type="submit" form="thema-formular">
          Thema speichern
        </SfxButton>
      </template>
    </SfxSheet>

    <ConfirmDialog
      v-model:open="confirmOpen"
      :title="`${topic.title} löschen?`"
      text="Methoden und Einträge bleiben erhalten. Du kannst das gleich danach rückgängig machen."
      confirm-label="Thema löschen"
      @confirm="removeTopic"
    />
  </article>
</template>

<style scoped>
.thema,
.thema__section,
.thema__form,
.thema__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.thema {
  gap: var(--space-4);
}

.thema__place,
.thema__muted {
  color: var(--muted);
  font-size: 0.9375rem;
  font-weight: 700;
}

.thema__tasks {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.thema__task {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.thema__toggle {
  flex: 1;
  min-width: 0;
}

.thema__remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--touch-min);
  height: var(--touch-min);
  border: 0;
  border-radius: var(--radius-md);
  background: var(--card);
  color: var(--leash);
  cursor: pointer;
}

.thema__task-form {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}

.thema__task-form > :first-child {
  align-self: stretch;
}
</style>
