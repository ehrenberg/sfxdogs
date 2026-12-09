<script setup lang="ts">
import { computed } from 'vue'

export interface WalkDay {
  date: string
  count: number
}

const props = withDefaults(
  defineProps<{
    days: readonly WalkDay[]
    label: string
    total?: number | null
    caption?: string
    hint?: string
    showCounts?: boolean
    todayLabel?: string
  }>(),
  { total: null, caption: '', hint: '', showCounts: false, todayLabel: '' },
)

const viewWidth = 600
const edge = 20
const middle = 70
const swing = 36
const wave = 0.748

function round(value: number): number {
  return Math.round(value * 10) / 10
}

function radius(count: number): number {
  if (count <= 0) {
    return 7
  }
  if (count === 1) {
    return 12
  }
  return count <= 3 ? 15 : 18
}

const stones = computed(() => {
  const gap = props.days.length > 1 ? (viewWidth - 2 * edge) / (props.days.length - 1) : 0
  return props.days.map((day, index) => ({
    date: day.date,
    count: day.count,
    x: round(edge + index * gap),
    y: round(middle + swing * Math.sin(wave * index)),
    r: radius(day.count),
  }))
})

const track = computed(() =>
  stones.value.map((stone) => `${String(stone.x)},${String(stone.y)}`).join(' '),
)
const today = computed(() => stones.value[stones.value.length - 1])
</script>

<template>
  <div class="walk-path" :class="{ 'walk-path--counts': showCounts }">
    <p v-if="total !== null || caption !== ''" class="walk-path__head">
      <span v-if="total !== null" class="walk-path__total">{{ total }}</span>
      <span class="walk-path__caption">{{ caption }}</span>
    </p>
    <svg class="walk-path__svg" viewBox="0 0 600 140" role="img" :aria-label="label">
      <polyline class="walk-path__track" :points="track" />
      <g v-for="stone in stones" :key="stone.date">
        <circle
          class="walk-path__stone"
          :class="{ 'walk-path__stone--filled': stone.count > 0 }"
          :cx="stone.x"
          :cy="stone.y"
          :r="stone.r"
        />
        <text
          v-if="showCounts && stone.count > 0"
          class="walk-path__count"
          :x="stone.x"
          :y="stone.y + 4"
        >
          {{ stone.count }}
        </text>
      </g>
      <text v-if="todayLabel !== '' && today" class="walk-path__today" :x="today.x" y="136">
        {{ todayLabel }}
      </text>
    </svg>
    <p v-if="hint !== ''" class="walk-path__hint">{{ hint }}</p>
  </div>
</template>

<style scoped>
.walk-path__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2);
}

.walk-path__total {
  color: var(--spark);
  font: 800 2.75rem/1 var(--font-display);
}

.walk-path__caption {
  font-size: 0.9375rem;
  font-weight: 800;
}

.walk-path__svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

.walk-path__track {
  fill: none;
  stroke: var(--sun-deep);
  stroke-width: 26;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.walk-path__stone {
  fill: var(--card);
  stroke: var(--sun-line);
  stroke-width: 3;
}

.walk-path__stone--filled {
  fill: var(--spark);
  stroke: none;
}

.walk-path--counts .walk-path__stone--filled {
  fill: var(--spark-strong);
}

.walk-path__count {
  fill: var(--white);
  font: 800 12px var(--font-text);
  text-anchor: middle;
}

.walk-path__today {
  fill: var(--muted);
  font: 700 12px var(--font-text);
  text-anchor: middle;
}

.walk-path__hint {
  color: var(--muted);
  font-size: 0.875rem;
}

@media (min-width: 960px) {
  .walk-path__total {
    font-size: 3.75rem;
  }

  .walk-path__caption {
    font-size: 1.125rem;
  }
}
</style>
