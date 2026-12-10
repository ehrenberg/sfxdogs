<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import BackBar from '@/ui/BackBar.vue'
import PageTitle from '@/ui/PageTitle.vue'
import SectionHeading from '@/ui/SectionHeading.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxToggle from '@/ui/SfxToggle.vue'
import { measureWith, paintCard } from '../domain/paintCard'
import {
  buildWeekCard,
  cardHeight,
  cardSummary,
  cardWidth,
  defaultOptions,
  fileName,
  layoutCard,
  readPalette,
} from '../domain/weekCard'
import { useWeekStore } from '../store'

const store = useWeekStore()

const canvas = ref<HTMLCanvasElement | null>(null)
const options = ref({ ...defaultOptions })
const message = ref('')
const failed = ref(false)
const shareOffered = ref(false)

const content = computed(() => buildWeekCard(store.input, options.value))
const summary = computed(() => cardSummary(content.value))

async function paint(): Promise<void> {
  const painter = canvas.value?.getContext('2d')
  if (!painter) {
    return
  }
  const palette = readPalette(getComputedStyle(document.documentElement))
  await Promise.all(
    [palette.fontDisplay, palette.fontText].map((family) =>
      document.fonts.load(`800 40px ${family}`),
    ),
  )
  paintCard(painter, layoutCard(content.value, palette, measureWith(painter)))
}

function toImage(): Promise<File> {
  return new Promise((resolve, reject) => {
    const element = canvas.value
    if (!element) {
      reject(new Error('Keine Karte'))
      return
    }
    element.toBlob((blob) => {
      if (blob) {
        resolve(new File([blob], fileName(store.today), { type: 'image/png' }))
      } else {
        reject(new Error('Kein Bild'))
      }
    }, 'image/png')
  })
}

function canShare(file: File): boolean {
  return 'canShare' in navigator && navigator.canShare({ files: [file] })
}

async function save(): Promise<void> {
  failed.value = false
  message.value = ''
  try {
    const file = await toImage()
    const link = document.createElement('a')
    const address = URL.createObjectURL(file)
    link.href = address
    link.download = file.name
    document.body.append(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(address)
    message.value = 'Das Bild liegt jetzt bei deinen Downloads.'
  } catch {
    failed.value = true
  }
}

async function share(): Promise<void> {
  failed.value = false
  message.value = ''
  try {
    const file = await toImage()
    await navigator.share({ files: [file], title: content.value.title })
  } catch (error) {
    failed.value = !(error instanceof DOMException && error.name === 'AbortError')
  }
}

watch(content, () => void paint(), { deep: true })

onMounted(async () => {
  store.refreshToday()
  await paint()
  shareOffered.value = canShare(new File([], fileName(store.today), { type: 'image/png' }))
})
</script>

<template>
  <article class="woche">
    <BackBar to="/fortschritt" label="Fortschritt" />
    <PageTitle
      title="Unsere Woche"
      sub="Für den Gruppenchat oder die Wand. Du entscheidest, was drauf ist."
    />

    <canvas
      ref="canvas"
      class="woche__card"
      :width="cardWidth"
      :height="cardHeight"
      role="img"
      :aria-label="summary"
    ></canvas>

    <section class="woche__section">
      <SectionHeading title="Was drauf ist" />
      <SfxToggle v-model="options.numbers" label="Zahlen der Woche" />
      <SfxToggle v-model="options.firstTime" label="Neues erstes Mal" />
      <SfxToggle v-model="options.path" label="Spazierweg" />
      <SfxToggle v-model="options.dogName" label="Name des Hundes" />
    </section>

    <p class="woche__hint">
      Das Bild entsteht auf deinem Gerät. Gesendet wird nichts, bis du es selbst teilst.
    </p>
    <SfxButton v-if="shareOffered" variant="spark" main block @click="share">Teilen</SfxButton>
    <SfxButton :variant="shareOffered ? 'soft' : 'spark'" block @click="save">
      Als Bild speichern
    </SfxButton>
    <p v-if="message !== ''" role="status">{{ message }}</p>
    <p v-if="failed" role="alert">Das hat nicht geklappt. Versuch es gleich nochmal.</p>
  </article>
</template>

<style scoped>
.woche,
.woche__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.woche {
  gap: var(--space-4);
}

.woche__card {
  width: 100%;
  max-width: calc(var(--space-12) * 9);
  height: auto;
  margin: 0 auto;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-note);
}

.woche__hint {
  color: var(--muted);
}
</style>
