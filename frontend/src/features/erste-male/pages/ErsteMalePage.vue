<script setup lang="ts">
import { computed, ref } from 'vue'
import TopBar from '@/app/TopBar.vue'
import { formatDay } from '@/app/dates'
import { genitive } from '@/features/heute/domain/momentText'
import { useDiaryStore } from '@/features/heute/store'
import { useDogsStore } from '@/features/hunde/store'
import ChipGroup from '@/ui/ChipGroup.vue'
import EmptyState from '@/ui/EmptyState.vue'
import FloatingAction from '@/ui/FloatingAction.vue'
import MilestoneWall from '@/ui/MilestoneWall.vue'
import PageTitle from '@/ui/PageTitle.vue'
import SfxButton from '@/ui/SfxButton.vue'
import { allCategories, filterByCategory, filterOptions, wallCount } from '../domain/firstTimeText'

const diary = useDiaryStore()
const dogs = useDogsStore()
const filter = ref<string[]>([allCategories])

const owner = computed(() => genitive(dogs.currentDog?.name ?? 'eurer'))
const notes = computed(() =>
  filterByCategory(diary.firstTimes, filter.value[0] ?? allCategories).map((entry) => ({
    id: entry.id,
    text: entry.title,
    date: formatDay(entry.happenedOn, diary.today),
    color: entry.noteColor,
    to: `/erste-male/${entry.id}`,
  })),
)
</script>

<template>
  <article class="erste-male">
    <TopBar />
    <PageTitle title="Erste Male" :eyebrow="wallCount(diary.firstTimes.length, owner)" />

    <template v-if="diary.firstTimes.length > 0">
      <ChipGroup v-model="filter" :options="filterOptions" label="Bereich" label-hidden required />
      <MilestoneWall
        v-if="notes.length > 0"
        :notes="notes"
        :label="`Erste Male an ${owner} Wand`"
      />
      <p v-else class="erste-male__none">In diesem Bereich hängt noch kein Zettel.</p>
      <FloatingAction to="/erste-male/neu">Erstes Mal</FloatingAction>
    </template>
    <EmptyState
      v-else
      icon="erste-male"
      title="Hier ist noch Platz"
      text="Das erste Mal, das du einträgst, hängt hier als Zettel."
    >
      <SfxButton to="/erste-male/neu">Erstes Mal eintragen</SfxButton>
    </EmptyState>
  </article>
</template>

<style scoped>
.erste-male {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding-bottom: calc(var(--touch-main) + var(--space-4));
}

.erste-male__none {
  color: var(--muted);
  font-weight: 700;
}
</style>
