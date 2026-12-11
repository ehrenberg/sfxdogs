<script setup lang="ts">
import { computed, watch } from 'vue'
import TopBar from '@/app/TopBar.vue'
import { dataLayer } from '@/app/dataLayer'
import { appVersion } from '@/app/version'
import { adminSubtitle } from '@/features/admin/domain/adminText'
import { useAdminStore } from '@/features/admin/store'
import { useDogsStore } from '@/features/hunde/store'
import { accountSubtitle } from '@/features/konto/domain/accountText'
import { learningSubtitle } from '@/features/lernen/domain/learningText'
import { useLearningStore } from '@/features/lernen/store'
import { useAccountStore } from '@/features/konto/store'
import { lastBackupText } from '@/features/sichern/domain/backup'
import { useBackupStore } from '@/features/sichern/store'
import { topicCountText } from '@/features/themen/domain/topicText'
import { useTopicsStore } from '@/features/themen/store'
import ListGroup from '@/ui/ListGroup.vue'
import ListRow from '@/ui/ListRow.vue'
import PageTitle from '@/ui/PageTitle.vue'
import SectionHeading from '@/ui/SectionHeading.vue'

const dogs = useDogsStore()
const backup = useBackupStore()
const topics = useTopicsStore()
const account = useAccountStore()
const learning = useLearningStore()
const admin = useAdminStore()

async function loadAdminQuietly(): Promise<void> {
  try {
    await admin.loadOverview()
  } catch {
    return
  }
}

watch(
  () => account.state.admin,
  (isAdmin) => {
    if (isAdmin) {
      void loadAdminQuietly()
    }
  },
  { immediate: true },
)

const dogNames = computed(() => dogs.dogs.map((dog) => dog.name).join(', '))
const lastBackup = computed(() => lastBackupText(backup.lastBackupAt, dataLayer().clock()))
</script>

<template>
  <article class="mehr">
    <TopBar />
    <PageTitle title="Mehr" />

    <ListGroup v-if="account.state.admin">
      <ListRow
        title="Admin"
        :subtitle="adminSubtitle(admin.overview)"
        icon="einstellungen"
        to="/admin"
      />
    </ListGroup>

    <ListGroup>
      <ListRow title="Hunde" :subtitle="dogNames" icon="hund" to="/mehr/hunde" />
      <ListRow
        title="Hund Charakter"
        subtitle="Aussehen gestalten, Wiese auf der Startseite"
        icon="funke"
        to="/mehr/aussehen"
      />
      <ListRow
        title="Themen und Methoden"
        :subtitle="topicCountText(topics.topics.length)"
        icon="thema"
        to="/themen"
      />
      <ListRow
        title="Gesundheit"
        subtitle="Tierarzt, Medikamente, Gewicht"
        icon="gesundheit"
        to="/mehr/gesundheit"
      />
    </ListGroup>

    <section class="mehr__section">
      <SectionHeading title="Einstellungen" />
      <ListGroup>
        <ListRow
          title="Konto"
          :subtitle="accountSubtitle(account.state)"
          icon="wolke"
          to="/mehr/konto"
        />
        <ListRow
          title="Sichern und Wiederherstellen"
          :subtitle="lastBackup"
          icon="export"
          to="/mehr/sichern"
        />
        <ListRow
          title="Beim Lernen helfen"
          :subtitle="learningSubtitle(learning.enabled)"
          icon="funke"
          to="/mehr/lernen"
        />
      </ListGroup>
    </section>

    <section class="mehr__section">
      <SectionHeading title="Über die App" />
      <ListGroup>
        <ListRow
          title="Feedback"
          subtitle="Idee, Fehler oder Lob"
          icon="feedback"
          to="/mehr/feedback"
        />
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
