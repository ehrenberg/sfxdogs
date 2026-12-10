<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { formatDayAndTime } from '@/app/dates'
import { useToastStore } from '@/app/toastStore'
import { toTimestamp } from '@/data'
import { useDiaryStore } from '@/features/heute/store'
import { useDogsStore } from '@/features/hunde/store'
import { useTopicsStore } from '@/features/themen/store'
import BackBar from '@/ui/BackBar.vue'
import CounterButton from '@/ui/CounterButton.vue'
import RatioResult from '@/ui/RatioResult.vue'
import SfxButton from '@/ui/SfxButton.vue'
import TaskCheckRow from '@/ui/TaskCheckRow.vue'
import { cheerText, ratioText, undoLast, undoMessage } from '../domain/ratio'
import type { EncounterKind, Encounters } from '../domain/ratio'
import { useWalksStore } from '../store'

type CheckState = 'open' | 'done' | 'missed'

const dogs = useDogsStore()
const diary = useDiaryStore()
const walks = useWalksStore()
const topics = useTopicsStore()
const toast = useToastStore()
const router = useRouter()

const encounters = reactive<Encounters>({ managed: 0, avoided: 0, escalated: 0 })
const log = ref<EncounterKind[]>([])
const checks = reactive<Record<string, CheckState>>({})
const announcement = ref('')
const failed = ref(false)
const saving = ref(false)

const startedAt = toTimestamp(diary.today)
const subtitle = computed(
  () =>
    `Gassi mit ${dogs.currentDog?.name ?? 'deinem Hund'} · ${formatDayAndTime(startedAt, diary.today)}`,
)

function sourceOf(topicId: string | null): string {
  const topic = topics.topics.find((entry) => entry.id === topicId)
  return topic ? `Thema ${topic.title}` : ''
}

function count(kind: EncounterKind): void {
  log.value = [...log.value, kind]
  announcement.value = ''
}

function undo(): void {
  const last = log.value.at(-1)
  if (last === undefined) {
    return
  }
  const result = undoLast(encounters, log.value)
  Object.assign(encounters, result.encounters)
  log.value = result.log
  announcement.value = undoMessage(last, encounters[last])
}

async function save(target: 'heute' | 'details'): Promise<void> {
  if (saving.value) {
    return
  }
  saving.value = true
  failed.value = false
  try {
    const decided = Object.fromEntries(
      Object.entries(checks)
        .filter(([, state]) => state !== 'open')
        .map(([taskId, state]) => [taskId, state === 'done']),
    )
    const walk = await walks.saveWalk({ ...encounters }, decided)
    toast.show({ message: 'Gut gemacht. Gespeichert.', undo: () => walks.removeWalk(walk.id) })
    await router.push(target === 'details' ? `/gassi/${walk.id}` : '/')
  } catch {
    failed.value = true
    saving.value = false
  }
}
</script>

<template>
  <article class="schnellcheck">
    <BackBar to="/" back-label="Schließen" icon="kreuz" />
    <div>
      <h1>Wie war’s?</h1>
      <p class="schnellcheck__sub">{{ subtitle }}</p>
    </div>

    <section v-if="walks.activeTasks.length > 0" class="schnellcheck__section">
      <h2>Eure Aufgaben</h2>
      <TaskCheckRow
        v-for="task in walks.activeTasks"
        :key="task.id"
        :model-value="checks[task.id] ?? 'open'"
        :title="task.title"
        :source="sourceOf(task.topicId)"
        @update:model-value="checks[task.id] = $event"
      />
    </section>

    <section class="schnellcheck__section">
      <h2>Begegnungen</h2>
      <div class="schnellcheck__counters">
        <CounterButton
          v-model="encounters.managed"
          label="Geschafft"
          variant="done"
          @increment="count('managed')"
        />
        <CounterButton
          v-model="encounters.avoided"
          label="Ausgewichen"
          variant="avoided"
          @increment="count('avoided')"
        />
        <CounterButton
          v-model="encounters.escalated"
          label="Eskaliert"
          variant="escalated"
          @increment="count('escalated')"
        />
      </div>
      <div class="schnellcheck__undo">
        <p class="schnellcheck__hint">Tippen zählt hoch. Ausweichen ist gutes Management.</p>
        <SfxButton variant="soft" :disabled="log.length === 0" @click="undo">Rückgängig</SfxButton>
      </div>
      <p class="schnellcheck__announcement visually-hidden" role="status">{{ announcement }}</p>
    </section>

    <RatioResult :ratio="ratioText(encounters)" :sentence="cheerText(encounters)" />

    <p v-if="failed" role="alert">
      Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.
    </p>
    <div class="schnellcheck__actions">
      <SfxButton variant="ghost" main @click="save('details')">Details ergänzen</SfxButton>
      <SfxButton main @click="save('heute')">Speichern</SfxButton>
    </div>
  </article>
</template>

<style scoped>
.schnellcheck,
.schnellcheck__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.schnellcheck {
  gap: var(--space-3);
}

.schnellcheck__section h2 {
  font-size: 1.25rem;
}

.schnellcheck__sub {
  color: var(--muted);
  font-size: 0.9375rem;
  font-weight: 700;
}

.schnellcheck__counters {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-2);
}

.schnellcheck__undo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.schnellcheck__hint {
  color: var(--muted);
  font-size: 0.8125rem;
}

.schnellcheck__actions {
  display: grid;
  grid-template-columns: 1fr 1.3fr;
  gap: var(--space-2);
}
</style>
