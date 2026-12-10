<script setup lang="ts">
import { ref } from 'vue'
import { appName } from '@/app/navigation'
import AffirmationCard from '@/ui/AffirmationCard.vue'
import AppHeader from '@/ui/AppHeader.vue'
import BackBar from '@/ui/BackBar.vue'
import CheckRow from '@/ui/CheckRow.vue'
import ChipGroup from '@/ui/ChipGroup.vue'
import ChoiceCard from '@/ui/ChoiceCard.vue'
import ChoiceGroup from '@/ui/ChoiceGroup.vue'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import CounterButton from '@/ui/CounterButton.vue'
import DateField from '@/ui/DateField.vue'
import DogAvatar from '@/ui/DogAvatar.vue'
import DogSwitcher from '@/ui/DogSwitcher.vue'
import EmptyState from '@/ui/EmptyState.vue'
import EntryCard from '@/ui/EntryCard.vue'
import ExampleTag from '@/ui/ExampleTag.vue'
import FloatingAction from '@/ui/FloatingAction.vue'
import HighlightCard from '@/ui/HighlightCard.vue'
import InfoBanner from '@/ui/InfoBanner.vue'
import InviteCard from '@/ui/InviteCard.vue'
import ListGroup from '@/ui/ListGroup.vue'
import ListRow from '@/ui/ListRow.vue'
import MediaRow from '@/ui/MediaRow.vue'
import MilestoneWall from '@/ui/MilestoneWall.vue'
import NoteColorPicker from '@/ui/NoteColorPicker.vue'
import NumberStepper from '@/ui/NumberStepper.vue'
import PageTitle from '@/ui/PageTitle.vue'
import ProgressBar from '@/ui/ProgressBar.vue'
import ProgressDots from '@/ui/ProgressDots.vue'
import RatioResult from '@/ui/RatioResult.vue'
import SectionHeading from '@/ui/SectionHeading.vue'
import SfxBadge from '@/ui/SfxBadge.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxCard from '@/ui/SfxCard.vue'
import SfxSheet from '@/ui/SfxSheet.vue'
import SfxToggle from '@/ui/SfxToggle.vue'
import StatusPill from '@/ui/StatusPill.vue'
import TaskCheckRow from '@/ui/TaskCheckRow.vue'
import TextArea from '@/ui/TextArea.vue'
import TextField from '@/ui/TextField.vue'
import UndoToast from '@/ui/UndoToast.vue'
import WalkPath from '@/ui/WalkPath.vue'
import type { ButtonVariant } from '@/ui/SfxButton.vue'
import type { NoteColor } from '@/ui/notes'

const buttonVariants: readonly ButtonVariant[] = [
  'primary',
  'spark',
  'soft',
  'ghost',
  'dashed',
  'text',
]
const dogs = [
  { id: 'bruno', name: 'Bruno', tone: 'spark' as const },
  { id: 'mila', name: 'Mila', tone: 'dusk' as const },
]
const tagOptions = [
  { value: 'windig', label: 'windig', icon: 'wind' as const },
  { value: 'regen', label: 'Regen', icon: 'regen' as const },
  { value: 'dunkel', label: 'dunkel', icon: 'dunkel' as const },
]
const days = [0, 1, 0, 2, 1, 0, 3, 1, 0, 0, 2, 4, 1, 1].map((count, index) => ({
  date: `2026-11-${String(index + 27).padStart(2, '0')}`,
  count,
}))
const notes = [
  { id: '1', text: 'Am Nachbarhund vorbei, ohne zu bellen.', date: '8. Dezember' },
  { id: '2', text: 'Erste Busfahrt ganz entspannt.', date: '2. November' },
  { id: '3', text: 'Allein geblieben, 20 Minuten.', date: '14. Oktober' },
]

const activeDog = ref('bruno')
const name = ref('Bruno')
const emptyName = ref('')
const note = ref('')
const date = ref('2026-12-10')
const distance = ref<number | null>(12)
const tags = ref(['windig'])
const sendFeedback = ref(false)
const firstTime = ref(true)
const storage = ref('device')
const noteColor = ref<NoteColor>('yellow')
const managed = ref(4)
const avoided = ref(1)
const escalated = ref(1)
const taskState = ref<'open' | 'done' | 'missed'>('open')
const sheetOpen = ref(false)
const confirmOpen = ref(false)
const toastOpen = ref(false)
</script>

<template>
  <article class="bausteine">
    <AppHeader :app-name="appName">
      <StatusPill label="Nur hier" icon="geraete" />
      <DogSwitcher v-model="activeDog" :dogs="dogs" add-label="Hund hinzufügen" />
    </AppHeader>
    <PageTitle title="Bausteine" eyebrow="Designsystem" sub="Alle Teile der Oberfläche." />

    <section class="bausteine__section" aria-labelledby="bausteine-knoepfe">
      <SectionHeading id="bausteine-knoepfe" title="Knöpfe"><ExampleTag /></SectionHeading>
      <div class="bausteine__row">
        <SfxButton v-for="variant in buttonVariants" :key="variant" :variant="variant">
          {{ variant }}
        </SfxButton>
        <SfxButton variant="icon" aria-label="Einstellungen">
          <SfxBadge tone="calm">i</SfxBadge>
        </SfxButton>
      </div>
      <SfxButton main block>Gut geklappt</SfxButton>
      <BackBar label="Schnellcheck" />
    </section>

    <section class="bausteine__section" aria-labelledby="bausteine-karten">
      <SectionHeading id="bausteine-karten" title="Karten" />
      <SfxCard>
        <MediaRow title="Bruno" text="4 Jahre, seit 2023 bei dir" display>
          <template #media><DogAvatar name="Bruno" tone="spark" /></template>
        </MediaRow>
      </SfxCard>
      <SfxCard tone="dusk-soft" compact>Tags zu dir bleiben nur auf diesem Gerät.</SfxCard>
      <AffirmationCard text="Ein schwerer Tag löscht keine guten Wochen." />
      <HighlightCard eyebrow="Neues erstes Mal" text="Am Nachbarhund vorbei, ohne zu bellen." />
      <EntryCard
        text="Jogger kam entgegen. Bruno hat sich zu mir umgedreht."
        :meta="['Jogger', '12 m', 'Käse']"
        first-time
      />
      <InviteCard title="Konto anlegen" text="Gesichert und auf allen Geräten." />
      <InfoBanner title="Du bist offline" icon="offline">
        Alles wird auf dem Gerät gespeichert.
      </InfoBanner>
      <EmptyState
        icon="pfote"
        title="Was hat heute gut geklappt?"
        text="Ein Blick zu dir, ein ruhiger Moment, ein Umweg zur rechten Zeit. Alles zählt."
      >
        <SfxButton>Gut geklappt</SfxButton>
      </EmptyState>
    </section>

    <section class="bausteine__section" aria-labelledby="bausteine-eingabe">
      <SectionHeading id="bausteine-eingabe" title="Eingabe" />
      <TextField v-model="name" label="Name" hint="So heißt dein Hund." />
      <TextField v-model="emptyName" label="Thema" error="Gib dem Thema einen Namen." />
      <TextArea v-model="note" label="Was hat gut geklappt?" />
      <DateField v-model="date" label="Datum" />
      <NumberStepper
        v-model="distance"
        label="Abstand"
        unit="m"
        decrease-label="Abstand verringern"
        increase-label="Abstand vergrößern"
      />
      <ChipGroup
        v-model="tags"
        :options="tagOptions"
        label="Umgebung"
        multiple
        add-label="eigener"
      />
      <SfxToggle
        v-model="sendFeedback"
        label="Mini Fragen"
        description="Gesendet wird nur deine Antwort und die App Version."
      />
      <CheckRow v-model="firstTime" label="Das war ein erstes Mal" icon="erste-male" />
      <ChoiceGroup legend="Wo sollen deine Daten liegen?">
        <ChoiceCard
          v-model="storage"
          value="account"
          name="speicherort"
          title="Mit Konto"
          text="Gesichert und auf allen Geräten."
          badge="Empfohlen"
          icon="wolke-haken"
        />
        <ChoiceCard
          v-model="storage"
          value="device"
          name="speicherort"
          title="Nur auf diesem Gerät"
          text="Ohne Anmeldung. Ein Konto geht auch später."
          icon="geraete"
        />
      </ChoiceGroup>
      <NoteColorPicker v-model="noteColor" label="Zettelfarbe" />
    </section>

    <section class="bausteine__section" aria-labelledby="bausteine-schnellcheck">
      <SectionHeading id="bausteine-schnellcheck" title="Schnellcheck" />
      <div class="bausteine__counters">
        <CounterButton v-model="managed" label="Geschafft" variant="done" />
        <CounterButton v-model="avoided" label="Ausgewichen" variant="avoided" />
        <CounterButton v-model="escalated" label="Eskaliert" variant="escalated" />
      </div>
      <RatioResult ratio="5 von 6 gut gelöst" sentence="Das Gute überwiegt deutlich." />
      <TaskCheckRow v-model="taskState" title="Blickkontakt belohnen" source="Hundebegegnungen" />
    </section>

    <section class="bausteine__section" aria-labelledby="bausteine-fortschritt">
      <SectionHeading id="bausteine-fortschritt" title="Fortschritt" />
      <SfxCard>
        <WalkPath
          :days="days"
          label="16 gute Momente in 14 Tagen"
          :total="16"
          caption="gute Momente in 14 Tagen"
          today-label="Heute"
        />
      </SfxCard>
      <MilestoneWall :notes="notes" label="Erste Male von Bruno" />
      <ProgressDots :current="2" :total="3" />
      <ProgressBar :value="0.6" label="Übernahme der Daten" />
    </section>

    <section class="bausteine__section" aria-labelledby="bausteine-listen">
      <SectionHeading id="bausteine-listen" title="Listen" />
      <ListGroup>
        <ListRow title="Themen" subtitle="3 in Arbeit" icon="thema" />
        <ListRow title="Daten sichern" icon="export" badge="Neu" />
      </ListGroup>
    </section>

    <section class="bausteine__section" aria-labelledby="bausteine-blaetter">
      <SectionHeading id="bausteine-blaetter" title="Blätter und Hinweise" />
      <div class="bausteine__row">
        <SfxButton variant="soft" @click="sheetOpen = true">Blatt öffnen</SfxButton>
        <SfxButton variant="soft" @click="confirmOpen = true">Nachfrage öffnen</SfxButton>
        <SfxButton variant="soft" @click="toastOpen = true">Hinweis zeigen</SfxButton>
      </div>
    </section>

    <FloatingAction class="bausteine__floating">Gut geklappt</FloatingAction>

    <SfxSheet v-model:open="sheetOpen" title="Hund wählen">
      <TextField v-model="name" label="Name" />
      <template #footer>
        <SfxButton variant="spark" main block @click="sheetOpen = false">Speichern</SfxButton>
      </template>
    </SfxSheet>
    <ConfirmDialog
      v-model:open="confirmOpen"
      title="Eintrag löschen?"
      text="Du kannst das gleich danach rückgängig machen."
      confirm-label="Löschen"
    />
    <UndoToast
      class="bausteine__toast"
      :open="toastOpen"
      message="Gespeichert"
      @action="toastOpen = false"
    />
  </article>
</template>

<style scoped>
.bausteine,
.bausteine__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.bausteine {
  gap: var(--space-6);
  padding-bottom: var(--space-12);
}

.bausteine__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.bausteine__counters {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-2);
}

.bausteine__floating {
  align-self: flex-end;
  box-shadow: var(--shadow-float);
}

.bausteine__toast {
  position: fixed;
  right: var(--space-4);
  bottom: calc(var(--nav-height) + var(--space-3));
  left: var(--space-4);
  z-index: 2;
}
</style>
