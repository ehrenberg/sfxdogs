<script setup lang="ts">
import { computed, onMounted, ref, useId } from 'vue'
import { useToastStore } from '@/app/toastStore'
import { toLocalDate } from '@/data'
import type { HealthEntry } from '@/data'
import { useDogsStore } from '@/features/hunde/store'
import BackBar from '@/ui/BackBar.vue'
import ChipGroup from '@/ui/ChipGroup.vue'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import DateField from '@/ui/DateField.vue'
import EmptyState from '@/ui/EmptyState.vue'
import HighlightCard from '@/ui/HighlightCard.vue'
import InfoBanner from '@/ui/InfoBanner.vue'
import ListGroup from '@/ui/ListGroup.vue'
import ListRow from '@/ui/ListRow.vue'
import PageTitle from '@/ui/PageTitle.vue'
import SectionHeading from '@/ui/SectionHeading.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxSheet from '@/ui/SfxSheet.vue'
import SfxToggle from '@/ui/SfxToggle.vue'
import TextArea from '@/ui/TextArea.vue'
import TextField from '@/ui/TextField.vue'
import {
  consentText,
  dateLabel,
  draftOf,
  emptyDraft,
  entrySubtitle,
  entryTitle,
  healthSections,
  isCurrentMedication,
  kindIcons,
  kindOf,
  kindOptions,
  nextHeatText,
  nextVetVisit,
  onServerText,
  readDraft,
  revokeText,
  titleLabel,
  vetVisitText,
  weightComparison,
} from '../domain/healthText'
import type { HealthDraftErrors } from '../domain/healthText'
import { useHealthStore } from '../store'

const store = useHealthStore()
const dogs = useDogsStore()
const toast = useToastStore()

const sheetOpen = ref(false)
const consentOpen = ref(false)
const revokeOpen = ref(false)
const forgetFailed = ref(false)
const revokeTextId = useId()
const editingId = ref('')
const kind = ref<string[]>(['vet'])
const title = ref('')
const happenedOn = ref('')
const time = ref('')
const until = ref('')
const weight = ref('')
const note = ref('')
const errors = ref<HealthDraftErrors>({})
const failed = ref(false)

const currentKind = computed(() => kindOf(kind.value[0]))
const options = computed(() => kindOptions(dogs.currentDog?.sex))
const sections = computed(() => healthSections(store.entries))
const nextVisit = computed(() => nextVetVisit(store.entries, store.today))
const sheetTitle = computed(() => (editingId.value === '' ? 'Neuer Eintrag' : 'Eintrag bearbeiten'))

onMounted(() => {
  store.refreshToday()
})

function sectionNote(section: { kind: string }): string {
  if (section.kind === 'weight') {
    return weightComparison(store.entries, store.today)
  }
  return section.kind === 'heat' ? nextHeatText(store.entries, store.today) : ''
}

function badgeOf(entry: HealthEntry): string {
  return entry.kind === 'medication' && !isCurrentMedication(entry, store.today) ? 'beendet' : ''
}

function fillForm(draft: ReturnType<typeof emptyDraft>): void {
  kind.value = [draft.kind]
  title.value = draft.title
  happenedOn.value = draft.happenedOn
  time.value = draft.time
  until.value = draft.until
  weight.value = draft.weight
  note.value = draft.note
  errors.value = {}
  failed.value = false
  sheetOpen.value = true
}

function openNew(): void {
  editingId.value = ''
  fillForm(emptyDraft('vet', toLocalDate(store.today)))
}

function openEdit(entry: HealthEntry): void {
  editingId.value = entry.id
  fillForm(draftOf(entry))
}

async function save(): Promise<void> {
  const result = readDraft({
    kind: currentKind.value,
    title: title.value,
    happenedOn: happenedOn.value,
    time: time.value,
    until: until.value,
    weight: weight.value,
    note: note.value,
  })
  errors.value = result.ok ? {} : result.errors
  if (!result.ok) {
    return
  }
  failed.value = false
  try {
    if (editingId.value === '') {
      await store.add(result.fields)
    } else {
      await store.change(editingId.value, result.fields)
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
    await store.remove(id)
    sheetOpen.value = false
    toast.show({ message: 'Eintrag entfernt', undo: () => store.restore(id) })
  } catch {
    failed.value = true
  }
}

async function onToggle(wanted: boolean): Promise<void> {
  if (wanted) {
    consentOpen.value = true
    return
  }
  if (await store.isOnServer()) {
    revokeOpen.value = true
    return
  }
  await store.allowSync(false)
}

async function forget(): Promise<void> {
  forgetFailed.value = false
  try {
    await store.forgetOnServer()
    toast.show({ message: 'Im Konto gelöscht' })
  } catch {
    forgetFailed.value = true
  }
}

async function revoke(withForget: boolean): Promise<void> {
  revokeOpen.value = false
  await store.allowSync(false)
  if (withForget) {
    await forget()
  }
}
</script>

<template>
  <article class="gesundheit">
    <BackBar to="/mehr" />
    <PageTitle title="Gesundheit" :eyebrow="dogs.currentDog?.name ?? ''" />

    <template v-if="store.entries.length > 0">
      <HighlightCard
        v-if="nextVisit"
        eyebrow="Nächster Termin"
        :text="`${entryTitle(nextVisit, store.today)}, ${vetVisitText(nextVisit, store.today)}`"
        icon="kalender"
      />
      <section v-for="section in sections" :key="section.kind" class="gesundheit__section">
        <SectionHeading :title="section.label" />
        <ListGroup>
          <ListRow
            v-for="entry in section.entries"
            :key="entry.id"
            :title="entryTitle(entry, store.today)"
            :subtitle="entrySubtitle(entry, store.today)"
            :icon="kindIcons[entry.kind]"
            :badge="badgeOf(entry)"
            @click="openEdit(entry)"
          />
        </ListGroup>
        <p v-if="sectionNote(section) !== ''" class="gesundheit__note">
          {{ sectionNote(section) }}
        </p>
      </section>
      <SfxButton variant="soft" block @click="openNew">Eintrag hinzufügen</SfxButton>
    </template>
    <EmptyState
      v-else
      icon="gesundheit"
      title="Noch nichts eingetragen"
      text="Tierarzt, Medikamente, Gewicht oder etwas, das dir aufgefallen ist. Trag ein, was du im Blick behalten magst."
    >
      <SfxButton @click="openNew">Eintrag hinzufügen</SfxButton>
    </EmptyState>

    <section class="gesundheit__section">
      <SectionHeading title="Wo die Daten bleiben" />
      <template v-if="store.hasAccount && store.syncLoaded">
        <SfxToggle
          label="Mit dem Konto abgleichen"
          icon="sync"
          :model-value="store.syncAllowed"
          @update:model-value="onToggle"
        />
        <p class="gesundheit__note">
          <template v-if="store.syncAllowed">
            Gesundheit wird verschlüsselt mit deinem Konto abgeglichen. Der Server kann sie nicht
            lesen.
          </template>
          <template v-else-if="store.syncRevoked">
            Aus. Neue Einträge bleiben ab jetzt auf diesem Gerät.
          </template>
          <template v-else>
            Aus. Gesundheitsdaten bleiben auf diesem Gerät, bis du hier einwilligst.
          </template>
        </p>
        <template v-if="!store.syncAllowed && store.onServerCount > 0">
          <p class="gesundheit__note">{{ onServerText(store.onServerCount) }}</p>
          <SfxButton variant="soft" block @click="forget">Im Konto löschen</SfxButton>
        </template>
        <p v-if="forgetFailed" role="alert">
          Das Löschen im Konto hat nicht geklappt. Auf deinem Gerät ist alles noch da. Versuch es
          gleich nochmal.
        </p>
      </template>
      <InfoBanner v-else-if="!store.hasAccount" icon="schloss">
        Gesundheitsdaten bleiben auf diesem Gerät. Sie werden nie geteilt, auch nicht anonym. In
        einer Sicherung als Datei sind sie enthalten.
      </InfoBanner>
    </section>

    <SfxSheet v-model:open="sheetOpen" :title="sheetTitle">
      <form id="gesundheit-formular" class="gesundheit__form" novalidate @submit.prevent="save">
        <ChipGroup v-model="kind" :options="options" label="Art" required />
        <TextField
          v-if="titleLabel(currentKind) !== ''"
          v-model="title"
          :label="titleLabel(currentKind)"
          :error="errors.title ?? ''"
        />
        <TextField
          v-if="currentKind === 'weight'"
          v-model="weight"
          label="Gewicht"
          unit="kg"
          inputmode="decimal"
          :error="errors.weight ?? ''"
          required
        />
        <DateField
          v-model="happenedOn"
          :label="dateLabel(currentKind)"
          :error="errors.happenedOn ?? ''"
          required
        />
        <TextField
          v-if="currentKind === 'vet'"
          v-model="time"
          label="Uhrzeit"
          hint="Wenn du magst, zum Beispiel 10:30."
          :error="errors.time ?? ''"
        />
        <DateField
          v-if="currentKind === 'medication'"
          v-model="until"
          label="Bis"
          hint="Wenn du magst"
          :error="errors.until ?? ''"
        />
        <TextArea v-model="note" label="Notiz" hint="Wenn du magst" />
        <p v-if="failed" role="alert">
          Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.
        </p>
      </form>
      <template #footer>
        <SfxButton variant="spark" main block type="submit" form="gesundheit-formular">
          Eintrag speichern
        </SfxButton>
        <SfxButton v-if="editingId !== ''" variant="text" block @click="remove">
          Eintrag entfernen
        </SfxButton>
      </template>
    </SfxSheet>

    <ConfirmDialog
      v-model:open="consentOpen"
      title="Gesundheit abgleichen?"
      :text="consentText(store.totalCount)"
      confirm-label="Einwilligen"
      @confirm="store.allowSync(true)"
    />

    <SfxSheet
      v-model:open="revokeOpen"
      title="Abgleich ausschalten?"
      close-label="Abbrechen"
      role="alertdialog"
      :described-by="revokeTextId"
    >
      <p :id="revokeTextId" class="gesundheit__dialog">{{ revokeText(store.onServerCount) }}</p>
      <template #footer>
        <SfxButton main block @click="revoke(true)">Im Konto löschen</SfxButton>
        <SfxButton variant="soft" block @click="revoke(false)">Im Konto behalten</SfxButton>
        <SfxButton variant="text" block data-autofocus @click="revokeOpen = false">
          Abbrechen
        </SfxButton>
      </template>
    </SfxSheet>
  </article>
</template>

<style scoped>
.gesundheit,
.gesundheit__section,
.gesundheit__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.gesundheit {
  gap: var(--space-4);
}

.gesundheit__dialog {
  max-width: 40ch;
}

.gesundheit__note {
  color: var(--muted);
}
</style>
