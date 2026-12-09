<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import DogAvatar from './DogAvatar.vue'
import SfxIcon from './SfxIcon.vue'
import type { DogTone } from './DogAvatar.vue'

export interface DogOption {
  id: string
  name: string
  photo?: string
  tone?: DogTone
}

const props = withDefaults(
  defineProps<{
    dogs: readonly DogOption[]
    label?: string
    addLabel?: string
    placement?: 'below' | 'above'
    onDark?: boolean
  }>(),
  { label: 'Hund wechseln', addLabel: '', placement: 'below', onDark: false },
)

const emit = defineEmits<{
  add: []
}>()

const activeId = defineModel<string>({ required: true })

const open = ref(false)
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const menu = ref<HTMLElement | null>(null)
const menuId = useId()

const activeDog = computed(() => props.dogs.find((dog) => dog.id === activeId.value))
const triggerName = computed(() => activeDog.value?.name ?? props.label)
const triggerLabel = computed(() =>
  activeDog.value === undefined ? props.label : `${props.label}, aktuell ${activeDog.value.name}`,
)

function items(): HTMLElement[] {
  return [...(menu.value?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])]
}

function focusItem(index: number): void {
  const all = items()
  all[(index + all.length) % all.length]?.focus()
}

async function openMenu(start: 'active' | 'last' = 'active'): Promise<void> {
  open.value = true
  await nextTick()
  const all = items()
  const active = all.findIndex((item) => item.getAttribute('aria-checked') === 'true')
  focusItem(start === 'last' ? all.length - 1 : Math.max(active, 0))
}

function closeMenu(returnFocus: boolean): void {
  open.value = false
  if (returnFocus) {
    trigger.value?.focus()
  }
}

function toggleMenu(): void {
  if (open.value) {
    closeMenu(true)
  } else {
    void openMenu()
  }
}

function choose(id: string): void {
  activeId.value = id
  closeMenu(true)
}

function add(): void {
  emit('add')
  closeMenu(true)
}

function onTriggerKeydown(event: KeyboardEvent): void {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    void openMenu()
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    void openMenu('last')
  }
}

function onMenuKeydown(event: KeyboardEvent): void {
  const all = items()
  const current = all.findIndex((item) => item === document.activeElement)
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    focusItem(current + 1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    focusItem(current - 1)
  } else if (event.key === 'Home') {
    event.preventDefault()
    focusItem(0)
  } else if (event.key === 'End') {
    event.preventDefault()
    focusItem(all.length - 1)
  } else if (event.key === 'Escape') {
    event.preventDefault()
    closeMenu(true)
  } else if (event.key === 'Tab') {
    closeMenu(false)
  }
}

function onDocumentPointerDown(event: Event): void {
  if (open.value && event.target instanceof Node && root.value?.contains(event.target) !== true) {
    closeMenu(false)
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown)
})
</script>

<template>
  <div
    ref="root"
    class="dog-switcher"
    :class="[`dog-switcher--${placement}`, { 'dog-switcher--on-dark': onDark }]"
  >
    <button
      ref="trigger"
      class="dog-switcher__trigger"
      type="button"
      aria-haspopup="menu"
      :aria-expanded="open"
      :aria-controls="open ? menuId : undefined"
      :aria-label="triggerLabel"
      @click="toggleMenu"
      @keydown="onTriggerKeydown"
    >
      <span class="dog-switcher__name">{{ triggerName }}</span>
      <SfxIcon name="chevron-unten" :size="16" />
    </button>
    <div
      v-if="open"
      :id="menuId"
      ref="menu"
      class="dog-switcher__menu"
      role="menu"
      :aria-label="label"
      @keydown="onMenuKeydown"
    >
      <button
        v-for="dog in dogs"
        :key="dog.id"
        class="dog-switcher__item"
        type="button"
        role="menuitemradio"
        tabindex="-1"
        :aria-checked="dog.id === activeId"
        @click="choose(dog.id)"
      >
        <DogAvatar :name="dog.name" :photo="dog.photo ?? ''" :tone="dog.tone ?? 'sun'" size="sm" />
        <span class="dog-switcher__item-name">{{ dog.name }}</span>
        <SfxIcon v-if="dog.id === activeId" name="haken" :size="20" />
      </button>
      <button
        v-if="addLabel !== ''"
        class="dog-switcher__item dog-switcher__item--add"
        type="button"
        role="menuitem"
        tabindex="-1"
        @click="add"
      >
        <span class="dog-switcher__plus"><SfxIcon name="plus" :size="20" /></span>
        <span class="dog-switcher__item-name">{{ addLabel }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.dog-switcher {
  position: relative;
  display: inline-block;
}

.dog-switcher__trigger {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  max-width: 100%;
  min-height: var(--touch-min);
  padding: 0 var(--space-4);
  border: 0;
  border-radius: var(--radius-pill);
  background: var(--leash);
  color: var(--on-dark);
  font: 800 0.9375rem/1 var(--font-text);
  cursor: pointer;
}

.dog-switcher__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dog-switcher--on-dark .dog-switcher__trigger {
  background: var(--sun);
  color: var(--leash);
}

.dog-switcher--on-dark .dog-switcher__trigger:focus-visible {
  outline-color: var(--on-dark);
}

.dog-switcher__menu {
  position: absolute;
  top: calc(100% + var(--space-2));
  right: 0;
  z-index: 4;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 14rem;
  padding: var(--space-2);
  border-radius: var(--radius-lg);
  background: var(--card);
  box-shadow: var(--shadow-float);
  color: var(--leash);
}

.dog-switcher--above .dog-switcher__menu {
  top: auto;
  right: auto;
  bottom: calc(100% + var(--space-2));
  left: 0;
}

.dog-switcher__item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--touch-min);
  padding: var(--space-1) var(--space-3) var(--space-1) var(--space-2);
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--leash);
  font: 700 1rem/1.2 var(--font-text);
  text-align: left;
  cursor: pointer;
}

.dog-switcher__item[aria-checked='true'] {
  background: var(--sun);
  font-weight: 800;
}

.dog-switcher__item-name {
  flex: 1;
}

.dog-switcher__plus {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border: 2px dashed var(--line-strong);
  border-radius: var(--radius-pill);
}
</style>
