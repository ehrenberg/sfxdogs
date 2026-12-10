<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToastStore } from '@/app/toastStore'
import BackBar from '@/ui/BackBar.vue'
import ChipGroup from '@/ui/ChipGroup.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxCard from '@/ui/SfxCard.vue'
import TextField from '@/ui/TextField.vue'
import { displayLink, extractSharedLink, isLink, sourceOfLink } from '../domain/sharedLink'
import { useTopicsStore } from '../store'

const store = useTopicsStore()
const toast = useToastStore()
const route = useRoute()
const router = useRouter()

function queryText(name: string): string {
  const value = route.query[name]
  return typeof value === 'string' ? value : ''
}

const shared = extractSharedLink({
  title: queryText('title'),
  text: queryText('text'),
  url: queryText('url'),
})
const inboxId = queryText('eingang')

const link = ref(shared.url)
const title = ref(shared.title)
const topic = ref<string[]>([])
const addingTopic = ref(false)
const newTopic = ref('')
const linkError = ref('')
const topicError = ref('')
const failed = ref(false)

const topicOptions = computed(() =>
  store.topics.map((entry) => ({ value: entry.id, label: entry.title })),
)

onMounted(async () => {
  if (inboxId === '') {
    return
  }
  const item = await store.inboxItemById(inboxId)
  if (!item) {
    await router.replace('/themen/eingang')
    return
  }
  link.value = item.url
  title.value = item.title ?? ''
})

function checkedLink(): string {
  const value = link.value.trim()
  linkError.value = isLink(value) ? '' : 'Füge einen Link ein, der mit https:// beginnt.'
  return linkError.value === '' ? value : ''
}

async function later(): Promise<void> {
  if (inboxId !== '') {
    await router.push('/themen/eingang')
    return
  }
  const url = checkedLink()
  if (url === '') {
    return
  }
  failed.value = false
  try {
    const item = await store.addInboxItem(url, title.value.trim())
    toast.show({
      message: 'Der Link wartet im Eingang',
      undo: () => store.removeInboxItem(item.id),
    })
    await router.push('/themen')
  } catch {
    failed.value = true
  }
}

async function save(): Promise<void> {
  const url = checkedLink()
  const wantsNewTopic = addingTopic.value && newTopic.value.trim() !== ''
  topicError.value =
    wantsNewTopic || topic.value.length > 0 ? '' : 'Wähle ein Thema oder tippe auf Später.'
  if (url === '' || topicError.value !== '') {
    return
  }
  failed.value = false
  try {
    const topicId = wantsNewTopic ? (await store.add(newTopic.value)).id : (topic.value[0] ?? '')
    await store.addMethod(topicId, {
      title: (title.value.trim() === '' ? displayLink(url) : title.value.trim()).slice(0, 200),
      source: sourceOfLink(url).slice(0, 120),
      url,
      status: 'wantToTry',
    })
    if (inboxId !== '') {
      await store.removeInboxItem(inboxId)
    }
    toast.show({ message: 'Als Methode gespeichert' })
    await router.push(`/themen/${topicId}`)
  } catch {
    failed.value = true
  }
}

async function discard(): Promise<void> {
  await store.removeInboxItem(inboxId)
  toast.show({ message: 'Link verworfen', undo: () => store.restoreInboxItem(inboxId) })
  await router.push('/themen/eingang')
}
</script>

<template>
  <article class="teilen">
    <BackBar to="/themen" back-label="Schließen" icon="kreuz" />
    <h1>Link merken</h1>
    <form class="teilen__form" novalidate @submit.prevent="save">
      <TextField
        v-model="link"
        label="Link"
        type="url"
        inputmode="url"
        :error="linkError"
        required
      />
      <TextField
        v-model="title"
        label="Wie willst du es dir merken?"
        hint="Zum Beispiel: Video zum Bogen laufen."
      />
      <ChipGroup
        v-model="topic"
        :options="topicOptions"
        label="Zu welchem Thema?"
        add-label="Neues Thema"
        @add="addingTopic = true"
      />
      <TextField
        v-if="addingTopic"
        v-model="newTopic"
        label="Neues Thema"
        hint="Zum Beispiel Radfahrer."
      />
      <p v-if="topicError !== ''" class="teilen__error" role="alert">{{ topicError }}</p>
      <SfxCard tone="dusk-soft" compact as="div">
        Wir laden nichts aus dem Netz nach. Der Link bleibt nur auf deinem Gerät.
      </SfxCard>
      <p v-if="failed" role="alert">
        Das hat nicht geklappt. Deine Daten sind noch da. Versuch es gleich nochmal.
      </p>
      <div class="teilen__actions">
        <SfxButton variant="ghost" main @click="later">Später</SfxButton>
        <SfxButton type="submit" main>Speichern</SfxButton>
      </div>
      <SfxButton v-if="inboxId !== ''" variant="text" block @click="discard">
        Link verwerfen
      </SfxButton>
    </form>
  </article>
</template>

<style scoped>
.teilen,
.teilen__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.teilen__error {
  font-weight: 700;
}

.teilen__actions {
  display: grid;
  grid-template-columns: 1fr 1.3fr;
  gap: var(--space-2);
}
</style>
