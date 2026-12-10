<script setup lang="ts">
import { computed } from 'vue'
import type { LearningKind } from '@/data'
import TagChip from '@/ui/TagChip.vue'
import { suggestionsFor } from '../domain/learningText'
import { useLearningStore } from '../store'

const props = defineProps<{
  kind: LearningKind
  query: string
  taken: readonly string[]
}>()

const emit = defineEmits<{
  pick: [text: string]
}>()

const store = useLearningStore()
const items = computed(() =>
  suggestionsFor(store.suggestions, props.kind, props.query, props.taken),
)
</script>

<template>
  <div v-if="items.length > 0" class="term-suggestions" role="group" aria-label="Vorschläge">
    <p class="term-suggestions__hint">Das nutzen auch andere:</p>
    <div class="term-suggestions__chips">
      <TagChip v-for="item in items" :key="item" variant="add" @click="emit('pick', item)">
        {{ item }}
      </TagChip>
    </div>
  </div>
</template>

<style scoped>
.term-suggestions,
.term-suggestions__chips {
  display: flex;
  gap: var(--space-2);
}

.term-suggestions {
  flex-direction: column;
}

.term-suggestions__chips {
  flex-wrap: wrap;
}

.term-suggestions__hint {
  color: var(--muted);
}
</style>
