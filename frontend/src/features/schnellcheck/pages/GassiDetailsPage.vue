<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { formatDayAndTime } from '@/app/dates'
import { useToastStore } from '@/app/toastStore'
import type { TagGroup, Walk } from '@/data'
import { useDiaryStore } from '@/features/heute/store'
import { useDogsStore } from '@/features/hunde/store'
import BackBar from '@/ui/BackBar.vue'
import ChipGroup from '@/ui/ChipGroup.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxCard from '@/ui/SfxCard.vue'
import SfxSheet from '@/ui/SfxSheet.vue'
import TextArea from '@/ui/TextArea.vue'
import TermSuggestions from '@/features/lernen/components/TermSuggestions.vue'
import TextField from '@/ui/TextField.vue'
import { ratioText } from '../domain/ratio'
import { useWalksStore } from '../store'

const walks = useWalksStore()
const diary = useDiaryStore()
const dogs = useDogsStore()
const toast = useToastStore()
const route = useRoute()
const router = useRouter()

const walk = ref<Walk>()
const chosen = ref<string[]>([])
const note = ref('')
const failed = ref(false)
const sheetOpen = ref(false)
const newTagGroup = ref<TagGroup>('environment')
const newTagName = ref('')

const groups = computed<readonly { group: TagGroup; label: string }[]>(() => [
  { group: 'environment', label: 'Umgebung' },
  { group: 'self', label: 'Ich' },
  { group: 'dog', label: dogs.currentDog?.name ?? 'Hund' },
])

const subtitle = computed(() =>
  walk.value
    ? `Gassi ${formatDayAndTime(walk.value.walkedAt, diary.today)} · ${ratioText(walk.value)}`
    : '',
)

function optionsOf(group: TagGroup): { value: string; label: string }[] {
  return walks.tags
    .filter((tag) => tag.group === group)
    .map((tag) => ({ value: tag.id, label: tag.name }))
}

function openNewTag(group: TagGroup): void {
  newTagGroup.value = group
  newTagName.value = ''
  sheetOpen.value = true
}

async function addTag(): Promise<void> {
  const name = newTagName.value.trim()
  if (name !== '') {
    const tag = await walks.addTag(name, newTagGroup.value)
    chosen.value = [...chosen.value, tag.id]
  }
  sheetOpen.value = false
}

onMounted(async () => {
  const id = typeof route.params.id === 'string' ? route.params.id : ''
  const details = await walks.loadDetails(id)
  if (!details) {
    await router.replace('/')
    return
  }
  walk.value = details.walk
  chosen.value = details.tagIds
  note.value = details.note
})

async function save(): Promise<void> {
  if (!walk.value) {
    return
  }
  failed.value = false
  try {
    await walks.saveDetails(walk.value.id, chosen.value, note.value)
    toast.show({ message: 'Gespeichert' })
    await router.push('/')
  } catch {
    failed.value = true
  }
}

async function remove(): Promise<void> {
  const id = walk.value?.id
  if (id === undefined) {
    return
  }
  await walks.removeWalk(id)
  toast.show({ message: 'Gassi gelöscht', undo: () => walks.restoreWalk(id) })
  await router.push('/')
}
</script>

<template>
  <article class="gassi-details">
    <BackBar to="/" />
    <div>
      <h1>Was war los?</h1>
      <p class="gassi-details__sub">{{ subtitle }}</p>
    </div>
    <form class="gassi-details__form" novalidate @submit.prevent="save">
      <ChipGroup
        v-for="entry in groups"
        :key="entry.group"
        v-model="chosen"
        :options="optionsOf(entry.group)"
        :label="entry.label"
        multiple
        add-label="eigener"
        @add="openNewTag(entry.group)"
      />
      <TextArea
        v-if="walk !== undefined && walk.escalated > 0"
        v-model="note"
        label="Beim Ausraster"
        hint="Was war der Auslöser? Nur für dich."
      />
      <SfxCard tone="dusk-soft" compact as="div">
        Tags und Notizen bleiben auf diesem Gerät.
      </SfxCard>
      <p v-if="failed" role="alert">
        Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.
      </p>
      <SfxButton type="submit" main block>Speichern</SfxButton>
      <SfxButton variant="text" block @click="remove">Gassi löschen</SfxButton>
    </form>

    <SfxSheet v-model:open="sheetOpen" title="Eigener Tag">
      <form id="tag-formular" novalidate @submit.prevent="addTag">
        <TextField v-model="newTagName" label="Name" hint="Zum Beispiel Baustelle." />
        <TermSuggestions
          v-if="newTagGroup === 'environment'"
          kind="tag"
          :query="newTagName"
          :taken="walks.tags.map((tag) => tag.name)"
          @pick="newTagName = $event"
        />
      </form>
      <template #footer>
        <SfxButton variant="spark" main block type="submit" form="tag-formular">
          Tag anlegen
        </SfxButton>
      </template>
    </SfxSheet>
  </article>
</template>

<style scoped>
.gassi-details,
.gassi-details__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.gassi-details__sub {
  color: var(--muted);
  font-size: 0.9375rem;
  font-weight: 700;
}
</style>
