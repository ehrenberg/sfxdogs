<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { dataLayer } from '@/app/dataLayer'
import BackBar from '@/ui/BackBar.vue'
import InfoBanner from '@/ui/InfoBanner.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxCard from '@/ui/SfxCard.vue'
import { importSummaryText, lastBackupText } from '../domain/backup'
import { useBackupStore } from '../store'

type Outcome = 'none' | 'exported' | 'imported' | 'unreadable' | 'failed'

const backup = useBackupStore()
const route = useRoute()
const fileInput = ref<HTMLInputElement | null>(null)
const outcome = ref<Outcome>('none')
const summary = ref('')

const onboarding = computed(() => route.meta.onboarding === true)
const backTarget = computed(() => (onboarding.value ? '/willkommen' : '/mehr'))
const lastBackup = computed(() => lastBackupText(backup.lastBackupAt, dataLayer().clock()))

async function exportNow(): Promise<void> {
  try {
    await backup.exportToFile()
    outcome.value = 'exported'
  } catch {
    outcome.value = 'failed'
  }
}

async function onFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) {
    return
  }
  try {
    const result = await backup.importFromText(await file.text())
    summary.value = importSummaryText(result.added, result.updated)
    outcome.value = 'imported'
  } catch {
    outcome.value = 'unreadable'
  }
}
</script>

<template>
  <article class="sichern">
    <BackBar :to="backTarget" :label="onboarding ? 'Willkommen' : 'Mehr'" />
    <h1>Sichern und Wiederherstellen</h1>

    <SfxCard v-if="!onboarding" class="sichern__card">
      <h2>Sicherung erstellen</h2>
      <p>
        Du bekommst eine Datei mit allen Einträgen. Sie bleibt bei dir. Fotos der Hunde sind nicht
        enthalten.
      </p>
      <p class="sichern__meta">{{ lastBackup }}</p>
      <SfxButton block @click="exportNow">Sicherung erstellen</SfxButton>
    </SfxCard>

    <SfxCard class="sichern__card">
      <h2>Sicherung einspielen</h2>
      <p>
        Wähle eine Datei aus SFX Dogs. Was schon da ist, bleibt. Bei doppelten Einträgen gewinnt der
        neuere Stand.
      </p>
      <SfxButton variant="ghost" block @click="fileInput?.click()">Datei wählen</SfxButton>
      <input
        ref="fileInput"
        class="visually-hidden"
        type="file"
        accept="application/json,.json"
        tabindex="-1"
        aria-label="Sicherung auswählen"
        @change="onFile"
      />
    </SfxCard>

    <div role="status">
      <InfoBanner v-if="outcome === 'exported'" title="Sicherung erstellt" icon="haken">
        Die Datei liegt jetzt bei deinen Downloads.
      </InfoBanner>
      <InfoBanner v-else-if="outcome === 'imported'" title="Sicherung eingespielt" icon="haken">
        {{ summary }}
        <template v-if="onboarding" #action>
          <SfxButton to="/">Weiter zu Heute</SfxButton>
        </template>
      </InfoBanner>
      <InfoBanner v-else-if="outcome === 'unreadable'" title="Diese Datei können wir nicht lesen">
        Sie stammt vielleicht nicht aus SFX Dogs oder ist unvollständig. Deine Daten auf dem Gerät
        sind unverändert.
      </InfoBanner>
      <InfoBanner v-else-if="outcome === 'failed'" title="Das hat nicht geklappt">
        Deine Daten sind noch da. Versuch es gleich nochmal.
      </InfoBanner>
    </div>
  </article>
</template>

<style scoped>
.sichern,
.sichern__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.sichern {
  gap: var(--space-4);
}

.sichern__card h2 {
  font-size: 1.25rem;
}

.sichern__meta {
  color: var(--muted);
  font-size: 0.875rem;
  font-weight: 700;
}
</style>
