<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { dataLayer } from '@/app/dataLayer'
import { useToastStore } from '@/app/toastStore'
import type { Dog } from '@/data'
import BackBar from '@/ui/BackBar.vue'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import DogAvatar from '@/ui/DogAvatar.vue'
import MediaRow from '@/ui/MediaRow.vue'
import SfxBadge from '@/ui/SfxBadge.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxCard from '@/ui/SfxCard.vue'
import SfxSheet from '@/ui/SfxSheet.vue'
import DogForm from '../components/DogForm.vue'
import { describeDog } from '../domain/dogText'
import type { PreparedPhoto } from '../domain/photo'
import { useDogsStore } from '../store'
import type { DogDraft } from '../store'

const formId = 'hund-formular'
const dogs = useDogsStore()
const toast = useToastStore()
const route = useRoute()
const router = useRouter()

const sheetOpen = ref(false)
const editing = ref<Dog>()
const archiving = ref<Dog>()
const confirmOpen = ref(false)
const failed = ref(false)

const today = computed(() => dataLayer().clock())
const sheetTitle = computed(() =>
  editing.value ? `${editing.value.name} bearbeiten` : 'Hund hinzufügen',
)
const initial = computed<DogDraft>(() =>
  editing.value
    ? { name: editing.value.name, born: editing.value.born, sex: editing.value.sex }
    : { name: '', born: null, sex: null },
)

function openNew(): void {
  editing.value = undefined
  sheetOpen.value = true
}

function openEdit(dog: Dog): void {
  editing.value = dog
  sheetOpen.value = true
}

function askArchive(dog: Dog): void {
  archiving.value = dog
  confirmOpen.value = true
}

async function save(draft: DogDraft, photo: PreparedPhoto | undefined): Promise<void> {
  failed.value = false
  try {
    if (editing.value) {
      await dogs.change(editing.value.id, draft)
      if (photo) {
        await dogs.setPhoto(editing.value.id, photo)
      }
    } else {
      await dogs.add(draft, photo)
    }
    sheetOpen.value = false
    toast.show({ message: 'Gespeichert' })
  } catch {
    failed.value = true
  }
}

async function archive(): Promise<void> {
  const dog = archiving.value
  if (!dog) {
    return
  }
  await dogs.archive(dog.id)
  toast.show({
    message: `${dog.name} ist archiviert`,
    undo: () => dogs.unarchive(dog.id),
  })
}

onMounted(() => {
  if (route.query.neu === '1') {
    openNew()
    void router.replace({ path: route.path })
  }
})
</script>

<template>
  <article class="hunde">
    <BackBar to="/mehr" label="Mehr" />
    <div class="hunde__intro">
      <h1>Eure Hunde</h1>
      <p>Jeder Hund hat seinen eigenen Weg, eigene Themen und eigene erste Male.</p>
    </div>

    <ul class="hunde__list">
      <SfxCard v-for="dog in dogs.dogs" :key="dog.id" as="li" class="hunde__dog">
        <MediaRow :title="dog.name" :text="describeDog(dog, today)" display>
          <template #media>
            <DogAvatar :name="dog.name" :photo="dogs.photoUrls[dog.id] ?? ''" :tone="dog.color" />
          </template>
          <template v-if="dog.id === dogs.currentDogId" #trailing>
            <SfxBadge>Aktiv</SfxBadge>
          </template>
        </MediaRow>
        <div class="hunde__actions">
          <SfxButton variant="sun" :aria-label="`${dog.name} bearbeiten`" @click="openEdit(dog)">
            Bearbeiten
          </SfxButton>
          <SfxButton
            variant="sun"
            :to="`/mehr/aussehen/${dog.id}`"
            :aria-label="`Aussehen von ${dog.name} gestalten`"
          >
            Aussehen
          </SfxButton>
          <SfxButton
            v-if="dogs.dogs.length > 1"
            variant="text"
            :aria-label="`${dog.name} archivieren`"
            @click="askArchive(dog)"
          >
            Archivieren
          </SfxButton>
        </div>
      </SfxCard>
    </ul>

    <SfxButton variant="dashed" main block @click="openNew">Hund hinzufügen</SfxButton>

    <section v-if="dogs.archivedDogs.length > 0" class="hunde__archived">
      <h2>Archiviert</h2>
      <ul class="hunde__list">
        <SfxCard v-for="dog in dogs.archivedDogs" :key="dog.id" as="li" compact class="hunde__row">
          <span class="hunde__archived-name">{{ dog.name }}</span>
          <SfxButton
            variant="sun"
            :aria-label="`${dog.name} zurückholen`"
            @click="dogs.unarchive(dog.id)"
          >
            Zurückholen
          </SfxButton>
        </SfxCard>
      </ul>
    </section>
    <p class="hunde__hint">
      Archivierte Hunde bleiben mit allen Erinnerungen erhalten und lassen sich jederzeit
      zurückholen.
    </p>

    <SfxSheet v-model:open="sheetOpen" :title="sheetTitle">
      <DogForm
        :key="editing?.id ?? 'neu'"
        :form-id="formId"
        :initial="initial"
        :photo-url="editing ? (dogs.photoUrls[editing.id] ?? '') : ''"
        submit-label="Speichern"
        @save="save"
      >
        <p v-if="failed" role="alert">
          Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.
        </p>
      </DogForm>
      <template #footer>
        <SfxButton variant="spark" main block type="submit" :form="formId">Speichern</SfxButton>
      </template>
    </SfxSheet>

    <ConfirmDialog
      v-model:open="confirmOpen"
      :title="`${archiving?.name ?? 'Hund'} archivieren?`"
      text="Alle Einträge bleiben erhalten. Du kannst den Hund jederzeit zurückholen."
      confirm-label="Archivieren"
      @confirm="archive"
    />
  </article>
</template>

<style scoped>
.hunde,
.hunde__intro,
.hunde__archived {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.hunde {
  gap: var(--space-4);
}

.hunde__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.hunde__dog {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.hunde__actions,
.hunde__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.hunde__row {
  justify-content: space-between;
}

.hunde__archived h2 {
  font-size: 1.25rem;
}

.hunde__archived-name {
  font-weight: 800;
}

.hunde__hint {
  color: var(--muted);
  font-size: 0.875rem;
}
</style>
