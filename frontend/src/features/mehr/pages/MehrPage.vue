<script setup lang="ts">
import { computed } from 'vue'
import TopBar from '@/app/TopBar.vue'
import { dataLayer } from '@/app/dataLayer'
import { appVersion } from '@/app/version'
import { useDogsStore } from '@/features/hunde/store'
import { lastBackupText } from '@/features/sichern/domain/backup'
import { useBackupStore } from '@/features/sichern/store'
import ListGroup from '@/ui/ListGroup.vue'
import ListRow from '@/ui/ListRow.vue'
import PageTitle from '@/ui/PageTitle.vue'
import SectionHeading from '@/ui/SectionHeading.vue'

const dogs = useDogsStore()
const backup = useBackupStore()

const dogNames = computed(() => dogs.dogs.map((dog) => dog.name).join(', '))
const lastBackup = computed(() => lastBackupText(backup.lastBackupAt, dataLayer().clock()))
</script>

<template>
  <article class="mehr">
    <TopBar />
    <PageTitle title="Mehr" />

    <ListGroup>
      <ListRow title="Hunde" :subtitle="dogNames" icon="hund" to="/mehr/hunde" />
    </ListGroup>

    <section class="mehr__section" aria-labelledby="mehr-einstellungen">
      <SectionHeading id="mehr-einstellungen" title="Einstellungen" />
      <ListGroup>
        <ListRow
          title="Sichern und Wiederherstellen"
          :subtitle="lastBackup"
          icon="export"
          to="/mehr/sichern"
        />
      </ListGroup>
    </section>

    <section class="mehr__section" aria-labelledby="mehr-ueber">
      <SectionHeading id="mehr-ueber" title="Über die App" />
      <ListGroup>
        <ListRow title="Datenschutz" icon="schloss" to="/mehr/datenschutz" />
        <ListRow
          title="Impressum"
          subtitle="bastianswelt.de/impressum"
          icon="info"
          href="https://bastianswelt.de/impressum"
          rel="noopener"
        />
      </ListGroup>
    </section>

    <p class="mehr__version">SFX Dogs {{ appVersion }} · sfxdogs.bastianswelt.de</p>
  </article>
</template>

<style scoped>
.mehr,
.mehr__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.mehr {
  gap: var(--space-6);
}

.mehr__version {
  color: var(--muted);
  font-size: 0.8125rem;
  text-align: center;
}
</style>
