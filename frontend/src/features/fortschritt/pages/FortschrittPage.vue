<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import TopBar from '@/app/TopBar.vue'
import { formatDay } from '@/app/dates'
import { useDogsStore } from '@/features/hunde/store'
import ChipGroup from '@/ui/ChipGroup.vue'
import EmptyState from '@/ui/EmptyState.vue'
import PageTitle from '@/ui/PageTitle.vue'
import SectionHeading from '@/ui/SectionHeading.vue'
import InviteCard from '@/ui/InviteCard.vue'
import SfxCard from '@/ui/SfxCard.vue'
import {
  bucketText,
  compareWeeks,
  daysUntilFirstComparison,
  distanceTrend,
  entryStreak,
  firstEntryAt,
  memoryClosing,
  patternMinimumDays,
  patternWaitingText,
  rangeOf,
  rangeOptions,
  rangeStart,
  ratioOf,
  rememberWhen,
  resolvedShareText,
  since,
  sinceText,
  sumEncounters,
  taggedDays,
  tagPatterns,
  timeOfDayPattern,
  totalOf,
  waitingText,
  weekBuckets,
} from '../domain/progress'
import type { Counted } from '../domain/progress'
import { useProgressStore } from '../store'

const dogs = useDogsStore()
const progress = useProgressStore()
const range = ref<string[]>(['all'])

watch(
  () => dogs.currentDogId,
  () => progress.load(),
  { immediate: true },
)

const dogName = computed(() => dogs.currentDog?.name ?? 'Euer Weg')
const entryTimes = computed(() => [
  ...progress.moments.map((moment) => moment.happenedAt),
  ...progress.walks.map((walk) => walk.walkedAt),
])
const firstAt = computed(() => firstEntryAt(entryTimes.value))
const from = computed(() => rangeStart(rangeOf(range.value[0]), progress.now))
const encounters = computed(() =>
  sumEncounters(since(progress.walks, (walk) => walk.walkedAt, from.value)),
)
const stats = computed(() => [
  {
    value: String(since(progress.moments, (moment) => moment.happenedAt, from.value).length),
    label: 'gute Momente',
  },
  {
    value: String(entryStreak(entryTimes.value, progress.now)),
    label: 'Tage am Stück mit Eintrag',
  },
  {
    value: String(progress.topics.filter((topic) => topic.status === 'settled').length),
    label: 'Themen gefestigt',
  },
  {
    value: resolvedShareText(encounters.value),
    label: totalOf(encounters.value) === 0 ? 'Begegnungen gezählt' : 'Begegnungen gut gelöst',
  },
])
const buckets = computed(() =>
  weekBuckets(
    progress.moments.map((moment) => moment.happenedAt),
    progress.now,
  ),
)
const highest = computed(() => Math.max(1, ...buckets.value.map((bucket) => bucket.count)))
const waitingDays = computed(() => daysUntilFirstComparison(firstAt.value, progress.now))
const comparison = computed(() => compareWeeks(progress.walks, progress.now))
const trend = computed(() => distanceTrend(progress.moments, progress.now))
const memory = computed(() => rememberWhen(progress.notes, progress.walks, progress.now))
const daysWithTags = computed(() => taggedDays(progress.walks, progress.walkTags))
const patterns = computed(() => {
  const timeOfDay = timeOfDayPattern(progress.walks)
  return [
    ...tagPatterns(progress.walks, progress.walkTags, progress.tags),
    ...(timeOfDay ? [timeOfDay] : []),
  ]
})
const settled = computed(() => progress.topics.filter((topic) => topic.status === 'settled'))

function segments(counted: Counted): { kind: string; count: number }[] {
  return [
    { kind: 'managed', count: counted.managed },
    { kind: 'avoided', count: counted.avoided },
    { kind: 'escalated', count: counted.escalated },
  ].filter((segment) => segment.count > 0)
}
</script>

<template>
  <article class="fortschritt">
    <TopBar />
    <PageTitle title="Fortschritt" :eyebrow="`${dogName}, ${sinceText(firstAt, progress.now)}`" />
    <p v-if="progress.failed" role="alert">
      Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.
    </p>

    <ChipGroup v-model="range" :options="rangeOptions" label="Zeitraum" label-hidden required />

    <ul class="fortschritt__stats">
      <SfxCard v-for="stat in stats" :key="stat.label" as="li" compact>
        <span class="fortschritt__value">{{ stat.value }}</span>
        <span class="fortschritt__label">{{ stat.label }}</span>
      </SfxCard>
    </ul>

    <section class="fortschritt__section">
      <SectionHeading title="Gute Momente pro Woche" />
      <SfxCard as="div">
        <ol class="fortschritt__bars">
          <li
            v-for="bucket in buckets"
            :key="bucket.label"
            class="fortschritt__bar"
            :class="{ 'fortschritt__bar--current': bucket.current }"
          >
            <span class="visually-hidden">{{ bucketText(bucket) }}</span>
            <span class="fortschritt__bar-count" aria-hidden="true">{{ bucket.count }}</span>
            <span class="fortschritt__bar-track" aria-hidden="true">
              <span
                class="fortschritt__bar-fill"
                :style="{ height: `${String(Math.round((bucket.count / highest) * 100))}%` }"
              ></span>
            </span>
            <span class="fortschritt__bar-label" aria-hidden="true">{{ bucket.label }}</span>
          </li>
        </ol>
      </SfxCard>
    </section>

    <section class="fortschritt__section">
      <SectionHeading title="So viel hat sich getan" />
      <SfxCard v-if="comparison" as="div" class="fortschritt__compare">
        <p class="fortschritt__lead">{{ comparison.text }}</p>
        <div
          v-for="week in [comparison.earlier, comparison.latest]"
          :key="week.label"
          class="fortschritt__week"
        >
          <span class="fortschritt__week-label">{{ week.label }}</span>
          <span class="fortschritt__stack" aria-hidden="true">
            <span
              v-for="segment in segments(week.counted)"
              :key="segment.kind"
              class="fortschritt__segment"
              :class="`fortschritt__segment--${segment.kind}`"
              :style="{ flexGrow: segment.count }"
            ></span>
          </span>
          <span class="fortschritt__week-ratio">{{ ratioOf(week.counted) }} gut gelöst</span>
        </div>
        <ul class="fortschritt__legend" aria-hidden="true">
          <li><span class="fortschritt__swatch fortschritt__segment--managed"></span>Geschafft</li>
          <li>
            <span class="fortschritt__swatch fortschritt__segment--avoided"></span>Ausgewichen
          </li>
          <li>
            <span class="fortschritt__swatch fortschritt__segment--escalated"></span>Eskaliert
          </li>
        </ul>
      </SfxCard>
      <EmptyState
        v-else-if="waitingDays > 0"
        icon="fortschritt"
        :title="waitingText(waitingDays)"
        text="Ab einer Woche zeigt dir die App, wie weit ihr gekommen seid."
      />
      <EmptyState
        v-else
        icon="fortschritt"
        title="Der Vergleich wächst noch"
        text="Sobald zwischen zwei Wochen mit gezählten Begegnungen etwas Zeit liegt, siehst du hier den Unterschied."
      />
    </section>

    <section v-if="memory || trend" class="fortschritt__section">
      <SectionHeading
        :title="
          memory ? `Weißt du noch? ${formatDay(memory.day, progress.now)}` : 'Damals und heute'
        "
      />
      <SfxCard tone="dusk" as="div" class="fortschritt__memory">
        <blockquote v-if="memory" class="fortschritt__quote">„{{ memory.text }}“</blockquote>
        <dl v-if="trend" class="fortschritt__trend">
          <div>
            <dt>Damals</dt>
            <dd>{{ trend.early }} m</dd>
          </div>
          <div>
            <dt>Heute</dt>
            <dd>{{ trend.recent }} m</dd>
          </div>
        </dl>
        <p v-if="memory">{{ memoryClosing(memory, trend) }}</p>
      </SfxCard>
    </section>

    <section class="fortschritt__section">
      <SectionHeading title="Muster" />
      <EmptyState
        v-if="daysWithTags < patternMinimumDays"
        icon="suche"
        title="Noch zu wenig für ein Muster"
        :text="patternWaitingText(daysWithTags)"
      />
      <SfxCard v-else as="div" class="fortschritt__patterns">
        <ul v-if="patterns.length > 0" class="fortschritt__pattern-list">
          <li v-for="pattern in patterns" :key="pattern.id">
            <p class="fortschritt__lead">{{ pattern.text }}</p>
            <p class="fortschritt__detail">{{ pattern.detail }}</p>
          </li>
        </ul>
        <p v-else class="fortschritt__lead">
          Bis jetzt zeigt sich kein klares Muster. Auch das ist eine Antwort.
        </p>
        <p class="fortschritt__detail">Kein Urteil, nur ein Hinweis.</p>
      </SfxCard>
    </section>

    <section v-if="settled.length > 0" class="fortschritt__section">
      <SectionHeading title="Gefestigt" />
      <SfxCard as="div">
        <ul class="fortschritt__settled">
          <li v-for="topic in settled" :key="topic.id">{{ topic.title }}</li>
        </ul>
      </SfxCard>
    </section>

    <InviteCard
      title="Unsere Woche teilen"
      text="Eine Karte als Bild für den Gruppenchat."
      icon="teilen"
      to="/fortschritt/woche"
    />
  </article>
</template>

<style scoped>
.fortschritt,
.fortschritt__section,
.fortschritt__compare,
.fortschritt__memory,
.fortschritt__patterns,
.fortschritt__pattern-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.fortschritt {
  gap: var(--space-4);
}

.fortschritt__stats,
.fortschritt__bars,
.fortschritt__legend,
.fortschritt__pattern-list,
.fortschritt__settled {
  margin: 0;
  padding: 0;
  list-style: none;
}

.fortschritt__stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2);
}

.fortschritt__value {
  display: block;
  font-family: var(--font-display);
  font-size: 2.25rem;
  font-weight: 800;
  line-height: 1;
}

.fortschritt__label,
.fortschritt__detail,
.fortschritt__week-label {
  color: var(--muted);
  font-size: 0.8125rem;
  font-weight: 700;
}

.fortschritt__bars {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  gap: var(--space-2);
}

.fortschritt__bar {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
}

.fortschritt__bar-count {
  font-size: 0.8125rem;
  font-weight: 800;
}

.fortschritt__bar-track {
  display: flex;
  align-items: flex-end;
  width: 100%;
  height: 6rem;
  border-radius: var(--radius-sm);
  background: var(--sun);
}

.fortschritt__bar-fill {
  display: block;
  width: 100%;
  min-height: var(--space-1);
  border-radius: var(--radius-sm);
  background: var(--sun-deep);
}

.fortschritt__bar--current .fortschritt__bar-fill {
  background: var(--spark);
}

.fortschritt__bar-label {
  color: var(--muted);
  font-size: 0.625rem;
  font-weight: 700;
  white-space: nowrap;
}

.fortschritt__lead {
  font-weight: 800;
}

.fortschritt__week {
  display: grid;
  grid-template-columns: 3.25rem 1fr;
  align-items: center;
  gap: var(--space-1) var(--space-2);
}

.fortschritt__week-ratio {
  grid-column: 2;
  font-size: 0.8125rem;
  font-weight: 700;
}

.fortschritt__stack {
  display: flex;
  height: var(--space-4);
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: var(--sun);
}

.fortschritt__segment {
  flex-basis: 0;
}

.fortschritt__segment--managed {
  background: var(--spark-strong);
}

.fortschritt__segment--avoided {
  background: var(--dusk);
}

.fortschritt__segment--escalated {
  background: var(--calm);
}

.fortschritt__legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  font-size: 0.8125rem;
  font-weight: 700;
}

.fortschritt__legend li {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}

.fortschritt__swatch {
  width: var(--space-3);
  height: var(--space-3);
  border-radius: var(--radius-sm);
}

.fortschritt__quote {
  margin: 0;
  font-size: 1.0625rem;
  font-weight: 700;
}

.fortschritt__trend {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2);
  margin: 0;
}

.fortschritt__trend dt {
  font-size: 0.8125rem;
  font-weight: 700;
}

.fortschritt__trend dd {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.75rem;
  font-weight: 800;
  line-height: 1.1;
}

.fortschritt__settled {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  font-weight: 800;
}

@media (min-width: 960px) {
  .fortschritt__stats {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
