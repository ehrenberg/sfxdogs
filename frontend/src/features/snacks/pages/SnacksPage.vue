<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import TopBar from '@/app/TopBar.vue'
import { useToastStore } from '@/app/toastStore'
import type { Aid } from '@/data'
import ChipGroup from '@/ui/ChipGroup.vue'
import EmptyState from '@/ui/EmptyState.vue'
import HighlightCard from '@/ui/HighlightCard.vue'
import ListGroup from '@/ui/ListGroup.vue'
import ListRow from '@/ui/ListRow.vue'
import PageTitle from '@/ui/PageTitle.vue'
import SectionHeading from '@/ui/SectionHeading.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxSheet from '@/ui/SfxSheet.vue'
import TextArea from '@/ui/TextArea.vue'
import TermSuggestions from '@/features/lernen/components/TermSuggestions.vue'
import TextField from '@/ui/TextField.vue'
import {
  aidSubtitle,
  aidView,
  nameLimit,
  noteLimit,
  ratingOf,
  ratingOptions,
  snackView,
  topSnackText,
  useCountText,
  viewOptions,
} from '../domain/snackRanking'
import { useSnacksStore } from '../store'

const store = useSnacksStore()
const toast = useToastStore()

const view = ref<string[]>([snackView])
const sheetOpen = ref(false)
const editingId = ref('')
const name = ref('')
const rating = ref<string[]>([])
const note = ref('')
const nameError = ref('')
const failed = ref(false)

const showsAids = computed(() => view.value[0] === aidView)
const sheetTitle = computed(() =>
  editingId.value === '' ? 'Neues Hilfsmittel' : 'Hilfsmittel bearbeiten',
)

onMounted(() => {
  store.refreshToday()
})

function openNew(): void {
  editingId.value = ''
  name.value = ''
  rating.value = []
  note.value = ''
  nameError.value = ''
  failed.value = false
  sheetOpen.value = true
}

function openEdit(aid: Aid): void {
  editingId.value = aid.id
  name.value = aid.name
  rating.value = aid.rating === null ? [] : [aid.rating]
  note.value = aid.note ?? ''
  nameError.value = ''
  failed.value = false
  sheetOpen.value = true
}

async function save(): Promise<void> {
  nameError.value = name.value.trim() === '' ? 'Wie heißt das Hilfsmittel? Ein Wort reicht.' : ''
  if (nameError.value !== '') {
    return
  }
  const draft = {
    name: name.value.trim().slice(0, nameLimit),
    rating: ratingOf(rating.value[0]),
    note: note.value.trim() === '' ? null : note.value.trim().slice(0, noteLimit),
  }
  failed.value = false
  try {
    if (editingId.value === '') {
      await store.addAid(draft)
    } else {
      await store.changeAid(editingId.value, draft)
    }
    sheetOpen.value = false
    toast.show({ message: 'Gespeichert' })
  } catch {
    failed.value = true
  }
}

async function remove(): Promise<void> {
  const id = editingId.value
  failed.value = false
  try {
    await store.removeAid(id)
    sheetOpen.value = false
    toast.show({ message: 'Hilfsmittel entfernt', undo: () => store.restoreAid(id) })
  } catch {
    failed.value = true
  }
}
</script>

<template>
  <article class="snacks">
    <TopBar />
    <PageTitle title="Tasche" eyebrow="Snacks und was euch sonst hilft" />
    <ChipGroup v-model="view" :options="viewOptions" label="Ansicht" label-hidden required />

    <template v-if="!showsAids">
      <template v-if="store.ranking.length > 0">
        <HighlightCard
          eyebrow="Top Snack bei guten Momenten"
          :text="topSnackText(store.ranking)"
          icon="snacks"
        />
        <section class="snacks__section">
          <SectionHeading title="Rangliste" />
          <ol class="snacks__ranking">
            <li v-for="(snack, index) in store.ranking" :key="snack.name" class="snacks__rank">
              <span class="snacks__place" aria-hidden="true">{{ index + 1 }}</span>
              <span class="snacks__name">{{ snack.name }}</span>
              <span class="snacks__count">{{ useCountText(snack.count) }}</span>
            </li>
          </ol>
          <p class="snacks__hint">Gezählt aus den guten Momenten der letzten 4 Wochen.</p>
        </section>
      </template>
      <EmptyState
        v-else
        icon="snacks"
        title="Noch keine Snacks"
        text="Trag bei einem guten Moment ein, was es gab. Dann siehst du hier, was am besten ankommt."
      >
        <SfxButton to="/eintrag">Guten Moment eintragen</SfxButton>
      </EmptyState>
    </template>

    <template v-else>
      <template v-if="store.aids.length > 0">
        <ListGroup>
          <ListRow
            v-for="aid in store.aids"
            :key="aid.id"
            :title="aid.name"
            :subtitle="aidSubtitle(aid)"
            icon="leine"
            @click="openEdit(aid)"
          />
        </ListGroup>
        <SfxButton variant="soft" block @click="openNew">Hilfsmittel anlegen</SfxButton>
      </template>
      <EmptyState
        v-else
        icon="leine"
        title="Noch keine Hilfsmittel"
        text="Schleppleine, Futterdummy, Schnüffelteppich? Sammle hier, was ihr nutzt und wie es klappt."
      >
        <SfxButton @click="openNew">Hilfsmittel anlegen</SfxButton>
      </EmptyState>
    </template>

    <SfxSheet v-model:open="sheetOpen" :title="sheetTitle">
      <form id="hilfsmittel-formular" class="snacks__form" novalidate @submit.prevent="save">
        <TextField
          v-model="name"
          label="Was nutzt ihr?"
          hint="Zum Beispiel Schleppleine 5 m."
          :error="nameError"
          required
        />
        <TermSuggestions
          kind="aid"
          :query="name"
          :taken="store.aids.map((aid) => aid.name)"
          @pick="name = $event"
        />
        <ChipGroup
          v-model="rating"
          :options="ratingOptions"
          label="Wie klappt es"
          hint="Wenn du magst"
        />
        <TextArea v-model="note" label="Notiz" hint="Wenn du magst" />
        <p v-if="failed" role="alert">
          Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.
        </p>
      </form>
      <template #footer>
        <SfxButton variant="spark" main block type="submit" form="hilfsmittel-formular">
          Hilfsmittel speichern
        </SfxButton>
        <SfxButton v-if="editingId !== ''" variant="text" block @click="remove">
          Hilfsmittel entfernen
        </SfxButton>
      </template>
    </SfxSheet>
  </article>
</template>

<style scoped>
.snacks,
.snacks__section,
.snacks__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.snacks {
  gap: var(--space-4);
}

.snacks__ranking {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.snacks__rank {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--touch-min);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  background: var(--card);
}

.snacks__place {
  min-width: var(--space-6);
  color: var(--spark-strong);
  font-family: var(--font-display);
  font-weight: 800;
  text-align: center;
}

.snacks__name {
  flex: 1;
  min-width: 0;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.snacks__count,
.snacks__hint {
  color: var(--muted);
}
</style>
