<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import SfxButton from '@/ui/SfxButton.vue'
import { caption } from '../domain/behaviour'
import type { BehaviourKind, UserAction } from '../domain/behaviour'
import { describeLook } from '../domain/look'
import type { Look } from '../domain/look'
import { paletteFrom } from '../domain/palette'
import { seededRandom } from '../domain/random'
import type { Stage, StageView } from '../scene/stage'

const props = withDefaults(
  defineProps<{
    name: string
    look: Look
    view?: StageView
    hour?: number
    goodMomentsToday?: number
    paused?: boolean
    seed?: string
  }>(),
  { view: 'meadow', hour: 12, goodMomentsToday: 0, paused: false, seed: '' },
)

const emit = defineEmits<{
  'update:paused': [paused: boolean]
}>()

type Status = 'loading' | 'ready' | 'unsupported'

const canvas = ref<HTMLCanvasElement | null>(null)
const status = ref<Status>('loading')
const behaviour = ref<BehaviourKind>('idle')
const announcement = ref('')
const reducedMotion = ref(false)
const frameInterval = 31
const slowFrameInterval = 100
const sampleFrames = 6
const slowFrame = 22
let interval = frameInterval
let sampled = 0
let spent = 0
let simplified = false
let stage: Stage | null = null
let frameHandle = 0
let lastTime = 0
let gone = false
let observer: ResizeObserver | null = null
let motionQuery: MediaQueryList | null = null

const still = computed(() => props.paused || reducedMotion.value)
const meadow = computed(() => props.view === 'meadow')
const line = computed(() =>
  meadow.value ? caption(props.name, behaviour.value) : describeLook(props.name, props.look),
)
const label = computed(() =>
  meadow.value ? `${props.name} auf der Wiese` : `So sieht ${props.name} aus`,
)

function tick(now: number): void {
  frameHandle = requestAnimationFrame(tick)
  if (document.hidden || lastTime === 0) {
    lastTime = document.hidden ? 0 : now
    return
  }
  const elapsed = now - lastTime
  if (elapsed >= interval) {
    lastTime = now
    const before = performance.now()
    stage?.frame(elapsed / 1000)
    measure(performance.now() - before)
  }
}

function measure(duration: number): void {
  sampled += 1
  spent += duration
  if (sampled < sampleFrames) {
    return
  }
  const slow = spent / sampled > slowFrame
  sampled = 0
  spent = 0
  if (slow && !simplified) {
    simplified = true
    stage?.simplify()
  } else if (slow) {
    interval = slowFrameInterval
  }
}

function stopLoop(): void {
  cancelAnimationFrame(frameHandle)
  frameHandle = 0
  lastTime = 0
}

function syncLoop(): void {
  stopLoop()
  if (stage === null) {
    return
  }
  stage.setStill(still.value)
  if (!still.value) {
    frameHandle = requestAnimationFrame(tick)
  }
}

function fit(): void {
  const element = canvas.value
  if (element !== null && stage !== null) {
    stage.resize(
      Math.max(1, element.clientWidth),
      Math.max(1, element.clientHeight),
      window.devicePixelRatio,
    )
  }
}

function onMotionChange(event: MediaQueryListEvent): void {
  reducedMotion.value = event.matches
}

function act(action: UserAction): void {
  if (stage === null) {
    return
  }
  stage.act(action)
  announcement.value = caption(props.name, behaviour.value)
}

onMounted(async () => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion.value = motionQuery.matches
  motionQuery.addEventListener('change', onMotionChange)
  const element = canvas.value
  if (element === null) {
    return
  }
  const { rendererFactory } = await import('../scene/webgl')
  const renderer = gone ? null : rendererFactory.create(element)
  if (renderer === null) {
    status.value = 'unsupported'
    return
  }
  const { createStage } = await import('../scene/stage')
  if (gone) {
    renderer.dispose()
    return
  }
  stage = createStage({
    view: props.view,
    look: props.look,
    palette: paletteFrom(document.documentElement),
    hour: props.hour,
    goodMomentsToday: props.goodMomentsToday,
    random: seededRandom(`${props.seed}${String(Date.now())}`),
    renderer,
    still: still.value,
    onBehaviour: (kind) => {
      behaviour.value = kind
    },
  })
  status.value = 'ready'
  fit()
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(fit)
    observer.observe(element)
  }
  syncLoop()
})

watch(still, syncLoop)

watch(
  () => props.look,
  (look) => {
    stage?.setLook(look)
  },
)

watch(
  () => props.goodMomentsToday,
  (now, before) => {
    if (now > before) {
      stage?.act('pet')
    }
  },
)

onBeforeUnmount(() => {
  gone = true
  stopLoop()
  observer?.disconnect()
  motionQuery?.removeEventListener('change', onMotionChange)
  stage?.dispose()
  stage = null
})
</script>

<template>
  <section class="dog-scene" :class="`dog-scene--${view}`" :aria-label="label">
    <div class="dog-scene__frame" :data-status="status">
      <canvas
        v-show="status !== 'unsupported'"
        ref="canvas"
        class="dog-scene__canvas"
        aria-hidden="true"
        @click="act('pet')"
      ></canvas>
      <p v-if="status === 'unsupported'" class="dog-scene__fallback">
        Die bewegte Ansicht läuft auf diesem Gerät nicht. {{ describeLook(name, look) }}
      </p>
    </div>
    <p v-if="status !== 'unsupported'" class="dog-scene__caption">{{ line }}</p>
    <div v-if="meadow && status !== 'loading'" class="dog-scene__actions">
      <template v-if="status === 'ready'">
        <SfxButton variant="soft" @click="act('pet')">Streicheln</SfxButton>
        <SfxButton variant="soft" @click="act('ball')">Ball werfen</SfxButton>
        <SfxButton variant="soft" @click="act('treat')">Leckerli</SfxButton>
        <SfxButton v-if="!reducedMotion" variant="text" @click="emit('update:paused', !paused)">
          {{ paused ? 'Weiterspielen' : 'Pause' }}
        </SfxButton>
      </template>
      <slot />
    </div>
    <p class="visually-hidden" role="status">{{ announcement }}</p>
  </section>
</template>

<style scoped>
.dog-scene {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.dog-scene__frame {
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  background: var(--card);
}

.dog-scene__canvas {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  touch-action: manipulation;
}

.dog-scene--portrait .dog-scene__canvas {
  height: var(--scene-portrait-height, 260px);
  aspect-ratio: auto;
}

.dog-scene__fallback {
  padding: var(--space-4);
  color: var(--muted);
}

.dog-scene__caption {
  font-weight: 700;
}

.dog-scene__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

@media (min-width: 960px) {
  .dog-scene--meadow .dog-scene__canvas {
    aspect-ratio: 16 / 7;
  }
}
</style>
