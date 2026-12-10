<script setup lang="ts">
import { computed } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import { formatDay } from '@/app/dates'
import { toLocalDate } from '@/data'
import BackBar from '@/ui/BackBar.vue'
import EmptyState from '@/ui/EmptyState.vue'
import ListGroup from '@/ui/ListGroup.vue'
import ListRow from '@/ui/ListRow.vue'
import SfxButton from '@/ui/SfxButton.vue'
import { displayLink } from '../domain/sharedLink'
import { useTopicsStore } from '../store'

const store = useTopicsStore()
const today = computed(() => dataLayer().clock())

function receivedOn(receivedAt: string): string {
  return formatDay(toLocalDate(new Date(receivedAt)), today.value)
}
</script>

<template>
  <article class="eingang">
    <BackBar to="/themen" label="Themen" />
    <h1>Geteilte Links</h1>
    <template v-if="store.inbox.length > 0">
      <p class="eingang__muted">Tippe einen Link an und ordne ihn einem Thema zu.</p>
      <ListGroup>
        <ListRow
          v-for="item in store.inbox"
          :key="item.id"
          :title="item.title ?? displayLink(item.url)"
          :subtitle="`${displayLink(item.url, 32)} · ${receivedOn(item.receivedAt)}`"
          icon="link"
          :to="`/teilen?eingang=${item.id}`"
        />
      </ListGroup>
    </template>
    <EmptyState
      v-else
      icon="link"
      title="Hier wartet nichts"
      text="Teile ein Video oder einen Artikel mit SFX Dogs, dann landet der Link hier."
    />
    <SfxButton variant="soft" block to="/teilen">Link einfügen</SfxButton>
  </article>
</template>

<style scoped>
.eingang {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.eingang__muted {
  color: var(--muted);
  font-weight: 700;
}
</style>
