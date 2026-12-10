<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import TopBar from '@/app/TopBar.vue'
import { dataLayer } from '@/app/dataLayer'
import TermSuggestions from '@/features/lernen/components/TermSuggestions.vue'
import ChipGroup from '@/ui/ChipGroup.vue'
import EmptyState from '@/ui/EmptyState.vue'
import InviteCard from '@/ui/InviteCard.vue'
import ListGroup from '@/ui/ListGroup.vue'
import ListRow from '@/ui/ListRow.vue'
import PageTitle from '@/ui/PageTitle.vue'
import SectionHeading from '@/ui/SectionHeading.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxSheet from '@/ui/SfxSheet.vue'
import TextField from '@/ui/TextField.vue'
import {
  allPlaces,
  filterByPlace,
  groupByStatus,
  inboxText,
  placeFilterOptions,
  placeIcons,
  placeOf,
  placeOptions,
  topicSubtitle,
} from '../domain/topicText'
import { useTopicsStore } from '../store'

const store = useTopicsStore()
const router = useRouter()

const filter = ref<string[]>([allPlaces])
const sheetOpen = ref(false)
const title = ref('')
const place = ref<string[]>([])
const titleError = ref('')
const failed = ref(false)

const now = computed(() => dataLayer().clock())
const groups = computed(() =>
  groupByStatus(filterByPlace(store.topics, filter.value[0] ?? allPlaces)),
)

function methodsOf(topicId: string) {
  return store.methods.filter((method) => method.topicId === topicId)
}

function openNew(): void {
  title.value = ''
  place.value = []
  titleError.value = ''
  failed.value = false
  sheetOpen.value = true
}

async function save(): Promise<void> {
  titleError.value = title.value.trim() === '' ? 'Gib dem Thema einen Namen. Ein Wort reicht.' : ''
  if (titleError.value !== '') {
    return
  }
  failed.value = false
  try {
    const topic = await store.add(title.value, undefined, placeOf(place.value[0]))
    sheetOpen.value = false
    await router.push(`/themen/${topic.id}`)
  } catch {
    failed.value = true
  }
}
</script>

<template>
  <article class="themen">
    <TopBar />
    <PageTitle title="Themen" eyebrow="Was ihr gerade übt" />

    <InviteCard
      v-if="store.inbox.length > 0"
      :title="inboxText(store.inbox.length)"
      text="Ordne sie zu, wenn du Zeit hast."
      icon="link"
      to="/themen/eingang"
    />

    <template v-if="store.topics.length > 0">
      <ChipGroup v-model="filter" :options="placeFilterOptions" label="Ort" label-hidden required />
      <section v-for="group in groups" :key="group.status" class="themen__section">
        <SectionHeading :title="group.label" />
        <ListGroup>
          <ListRow
            v-for="topic in group.topics"
            :key="topic.id"
            :title="topic.title"
            :subtitle="topicSubtitle(topic, methodsOf(topic.id), now)"
            :icon="topic.place === null ? 'thema' : placeIcons[topic.place]"
            :to="`/themen/${topic.id}`"
          />
        </ListGroup>
      </section>
      <p v-if="groups.length === 0" class="themen__none">An diesem Ort übt ihr gerade nichts.</p>
      <SfxButton variant="soft" block @click="openNew">Thema anlegen</SfxButton>
    </template>
    <EmptyState
      v-else
      icon="thema"
      title="Noch keine Themen"
      text="Was übt ihr gerade? Hunde, Radfahrer, die Bahn? Ein Thema reicht für den Anfang."
    >
      <SfxButton @click="openNew">Thema anlegen</SfxButton>
    </EmptyState>
    <SfxButton variant="text" block to="/teilen">Link einfügen</SfxButton>

    <SfxSheet v-model:open="sheetOpen" title="Neues Thema">
      <form id="thema-formular" class="themen__form" novalidate @submit.prevent="save">
        <TextField
          v-model="title"
          label="Was übt ihr?"
          hint="Zum Beispiel Hundebegegnungen."
          :error="titleError"
          required
        />
        <TermSuggestions
          kind="topic"
          :query="title"
          :taken="store.topics.map((topic) => topic.title)"
          @pick="title = $event"
        />
        <ChipGroup v-model="place" :options="placeOptions" label="Wo" hint="Wenn du magst" />
        <p v-if="failed" role="alert">
          Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.
        </p>
      </form>
      <template #footer>
        <SfxButton variant="spark" main block type="submit" form="thema-formular">
          Thema speichern
        </SfxButton>
      </template>
    </SfxSheet>
  </article>
</template>

<style scoped>
.themen,
.themen__section,
.themen__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.themen {
  gap: var(--space-4);
}

.themen__none {
  color: var(--muted);
  font-weight: 700;
}
</style>
