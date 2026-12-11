<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import BackBar from '@/ui/BackBar.vue'
import CheckRow from '@/ui/CheckRow.vue'
import InfoBanner from '@/ui/InfoBanner.vue'
import PageTitle from '@/ui/PageTitle.vue'
import SectionHeading from '@/ui/SectionHeading.vue'
import SfxCard from '@/ui/SfxCard.vue'
import SfxToggle from '@/ui/SfxToggle.vue'
import { candidateGroups, neverSent, previewRows, toggleDescription } from '../domain/learningText'
import { useLearningStore } from '../store'

const store = useLearningStore()
const message = ref('')

const rows = computed(() => (store.preview === null ? [] : previewRows(store.preview)))

const groups = computed(() => candidateGroups(store.candidates))

onMounted(() => {
  void store.loadPreview()
})

async function onToggle(wanted: boolean): Promise<void> {
  message.value = ''
  try {
    await store.setEnabled(wanted)
    message.value = wanted
      ? 'Danke. Dein erstes Paket ist gesendet.'
      : 'Ausgeschaltet. Was von dir da war, ist auf dem Server gelöscht.'
  } catch {
    message.value = wanted
      ? 'Eingeschaltet. Das Paket geht raus, sobald du wieder Netz hast.'
      : 'Ausgeschaltet. Das Löschen auf dem Server holt die App nach, sobald du wieder Netz hast.'
  }
}
</script>

<template>
  <article class="lernen">
    <BackBar to="/mehr" label="Mehr" />
    <PageTitle title="Beim Lernen helfen" />
    <p>
      Die App schickt einmal pro Woche ein kleines Paket. Daraus entstehen bessere Vorschläge für
      alle. Basti sieht die Begriffe ohne Bezug zu dir und nimmt passende in die Auswahl auf. Wer
      mithilft, sieht sie als Vorschlag beim Anlegen. Du kannst jeden Begriff abwählen oder alles
      ausschalten.
    </p>

    <SfxToggle
      label="Beim Lernen helfen"
      icon="funke"
      :model-value="store.enabled"
      @update:model-value="onToggle"
    />
    <p class="lernen__muted">{{ toggleDescription(store.enabled) }}</p>
    <div role="status">
      <InfoBanner v-if="message !== ''">{{ message }}</InfoBanner>
    </div>

    <section class="lernen__section">
      <SectionHeading title="So sieht dein Paket aus" />
      <p class="lernen__muted">Genau diese Zeilen würden diese Woche gesendet.</p>
      <SfxCard as="div">
        <dl class="lernen__rows">
          <div v-for="row in rows" :key="row.label" class="lernen__row">
            <dt>{{ row.label }}</dt>
            <dd>{{ row.value }}</dd>
          </div>
        </dl>
      </SfxCard>
    </section>

    <section v-if="groups.length > 0" class="lernen__section">
      <SectionHeading title="Begriffe auswählen" />
      <p class="lernen__muted">
        Nimm den Haken weg, wenn ein Begriff nicht mitgehen soll. Die App merkt sich das.
      </p>
      <fieldset v-for="group in groups" :key="group.kind" class="lernen__group">
        <legend>{{ group.label }}</legend>
        <CheckRow
          v-for="candidate in group.candidates"
          :key="candidate.text"
          :label="candidate.text"
          :model-value="candidate.included"
          @update:model-value="store.setIncluded(candidate, $event)"
        />
      </fieldset>
    </section>

    <section class="lernen__section">
      <SectionHeading title="Nie dabei" />
      <ul class="lernen__never">
        <li v-for="item in neverSent" :key="item">{{ item }}</li>
      </ul>
    </section>

    <section class="lernen__section">
      <SectionHeading title="Was sonst gesendet wird" />
      <p>Feedback nur, wenn du es abschickst.</p>
      <p>Mini Fragen nur, wenn du sie einschaltest: deine Antwort und sonst nichts.</p>
      <p>Mit Konto deine Einträge, verschlüsselt auf deinem Gerät.</p>
      <p>Sonst nichts. Keine Tracker, keine fremden Server, keine Schriften von außen.</p>
    </section>
  </article>
</template>

<style scoped>
.lernen,
.lernen__section,
.lernen__rows {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.lernen {
  gap: var(--space-4);
}

.lernen__rows {
  margin: 0;
}

.lernen__group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  border: 0;
}

.lernen__group legend {
  padding: 0;
  margin-bottom: var(--space-2);
  font-weight: 800;
}

.lernen__row dt {
  font-weight: 800;
}

.lernen__row dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.lernen__muted {
  color: var(--muted);
}

.lernen__never {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.lernen__never li {
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-pill);
}
</style>
