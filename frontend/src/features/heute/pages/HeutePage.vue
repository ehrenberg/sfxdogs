<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import TopBar from '@/app/TopBar.vue'
import { addDays, formatDayAndTime, formatLongDate } from '@/app/dates'
import { toLocalDate } from '@/data'
import DogScene from '@/features/charakter/components/DogScene.vue'
import { useCharacterStore } from '@/features/charakter/store'
import { isRecent } from '@/features/erste-male/domain/firstTimeText'
import SurveyCard from '@/features/feedback/components/SurveyCard.vue'
import { useFeedbackStore } from '@/features/feedback/store'
import { useDogsStore } from '@/features/hunde/store'
import { useAccountStore } from '@/features/konto/store'
import { inviteText, inviteTitle } from '@/features/lernen/domain/learningText'
import { useLearningStore } from '@/features/lernen/store'
import { ratioText } from '@/features/schnellcheck/domain/ratio'
import { useWalksStore } from '@/features/schnellcheck/store'
import { useTopicsStore } from '@/features/themen/store'
import AffirmationCard from '@/ui/AffirmationCard.vue'
import EmptyState from '@/ui/EmptyState.vue'
import EntryCard from '@/ui/EntryCard.vue'
import FloatingAction from '@/ui/FloatingAction.vue'
import HighlightCard from '@/ui/HighlightCard.vue'
import InfoBanner from '@/ui/InfoBanner.vue'
import ListGroup from '@/ui/ListGroup.vue'
import ListRow from '@/ui/ListRow.vue'
import PageTitle from '@/ui/PageTitle.vue'
import SectionHeading from '@/ui/SectionHeading.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxCard from '@/ui/SfxCard.vue'
import WalkPath from '@/ui/WalkPath.vue'
import { momentMeta } from '../domain/momentText'
import { pathCaption, pathLabel, totalOf, walkDays } from '../domain/walkPath'
import { useDiaryStore } from '../store'

const dogs = useDogsStore()
const diary = useDiaryStore()
const walks = useWalksStore()
const topics = useTopicsStore()
const account = useAccountStore()
const feedback = useFeedbackStore()
const learning = useLearningStore()
const character = useCharacterStore()

const dogName = computed(() => dogs.currentDog?.name ?? 'deinem Hund')
const days = computed(() =>
  walkDays(
    diary.moments.map((moment) => moment.happenedAt),
    diary.today,
  ),
)
const total = computed(() => totalOf(days.value))
const newFirstTime = computed(() =>
  diary.firstTimes.find((entry) =>
    isRecent(entry.happenedOn, toLocalDate(addDays(diary.today, -2))),
  ),
)
const firstTimeMoments = computed(
  () => new Set(diary.firstTimes.map((entry) => entry.momentId).filter((id) => id !== null)),
)

onMounted(() => {
  diary.refreshToday()
  void account.refreshHint()
  void feedback.loadQuestion()
})
</script>

<template>
  <article class="heute">
    <TopBar />
    <PageTitle :title="`Heute mit ${dogName}`" :eyebrow="formatLongDate(diary.today)" />

    <DogScene
      v-if="character.enabled && dogs.currentDog"
      :key="dogs.currentDog.id"
      :name="dogs.currentDog.name"
      :look="character.lookFor(dogs.currentDog.id)"
      :hour="diary.today.getHours()"
      :good-moments-today="diary.todaysMoments.length"
      :paused="character.paused"
      :seed="dogs.currentDog.id"
      @update:paused="character.setPaused"
    >
      <SfxButton variant="text" :to="`/mehr/aussehen/${dogs.currentDog.id}`">
        Aussehen ändern
      </SfxButton>
    </DogScene>

    <SfxCard>
      <WalkPath
        v-if="total > 0"
        :days="days"
        :label="pathLabel(total)"
        :total="total"
        :caption="pathCaption(total)"
        today-label="Heute"
      />
      <WalkPath
        v-else
        :days="days"
        :label="pathLabel(0)"
        caption="Euer Weg beginnt heute"
        hint="Jeder gute Moment füllt einen Stein."
      />
    </SfxCard>

    <AffirmationCard
      v-if="diary.affirmation !== ''"
      :text="diary.affirmation"
      @next="diary.nextAffirmation"
    />

    <HighlightCard v-if="newFirstTime" eyebrow="Neues erstes Mal" :text="newFirstTime.title" />

    <section class="heute__section">
      <SectionHeading title="Heute" />
      <ul v-if="diary.todaysMoments.length > 0" class="heute__entries">
        <li v-for="moment in diary.todaysMoments" :key="moment.id">
          <RouterLink class="heute__entry" :to="`/eintrag/${moment.id}`">
            <EntryCard
              :text="moment.text"
              :meta="momentMeta(moment, topics.topics)"
              :first-time="firstTimeMoments.has(moment.id)"
            />
          </RouterLink>
        </li>
      </ul>
      <EmptyState
        v-else
        icon="herz"
        title="Was hat heute gut geklappt?"
        text="Ein Blick zu dir, ein ruhiger Moment, ein Umweg zur rechten Zeit. Alles zählt."
      />
    </section>

    <section class="heute__section">
      <SectionHeading title="Gassi" />
      <ListGroup v-if="walks.todaysWalks.length > 0">
        <ListRow
          v-for="walk in walks.todaysWalks"
          :key="walk.id"
          :title="ratioText(walk)"
          :subtitle="`Gassi ${formatDayAndTime(walk.walkedAt, diary.today)} · Details ergänzen`"
          icon="leine"
          :to="`/gassi/${walk.id}`"
        />
      </ListGroup>
      <SfxButton variant="soft" block to="/schnellcheck">Schnellcheck nach dem Gassi</SfxButton>
    </section>

    <SurveyCard />

    <InfoBanner
      v-if="account.hintDue"
      title="Deine Einträge liegen nur auf diesem Gerät"
      icon="wolke"
    >
      Mit einem Konto sind sie zusätzlich verschlüsselt gesichert. Es geht auch ohne.
      <template #action>
        <SfxButton variant="text" to="/mehr/konto">Konto anlegen</SfxButton>
        <SfxButton variant="text" @click="account.postponeHint">Später</SfxButton>
      </template>
    </InfoBanner>

    <InfoBanner v-if="learning.undecided" :title="inviteTitle" icon="funke">
      {{ inviteText }}
      <template #action>
        <SfxButton variant="text" @click="learning.join">Mitmachen</SfxButton>
        <SfxButton variant="text" @click="learning.choose(false)">Lieber nicht</SfxButton>
        <SfxButton variant="text" to="/mehr/lernen">Was gesendet wird</SfxButton>
      </template>
    </InfoBanner>

    <FloatingAction to="/eintrag">Gut geklappt</FloatingAction>
  </article>
</template>

<style scoped>
.heute,
.heute__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.heute {
  padding-bottom: calc(var(--touch-main) + var(--space-4));
}

.heute__entries {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.heute__entry {
  display: block;
  border-radius: var(--radius-lg);
  color: inherit;
  text-decoration: none;
}
</style>
