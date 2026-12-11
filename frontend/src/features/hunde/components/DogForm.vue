<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { dataLayer } from '@/app/dataLayer'
import type { DogSex } from '@/data'
import ChipGroup from '@/ui/ChipGroup.vue'
import DogAvatar from '@/ui/DogAvatar.vue'
import SfxButton from '@/ui/SfxButton.vue'
import TextField from '@/ui/TextField.vue'
import {
  bornErrorText,
  bornHint,
  bornLabel,
  nameErrorText,
  parseBirthYear,
  sexOptions,
} from '../domain/dogText'
import { preparePhoto } from '../domain/photo'
import type { PreparedPhoto } from '../domain/photo'
import type { DogDraft } from '../store'

const props = withDefaults(
  defineProps<{
    initial?: DogDraft
    photoUrl?: string
    submitLabel: string
    formId?: string
  }>(),
  { initial: () => ({ name: '', born: null, sex: null }), photoUrl: '', formId: '' },
)

const emit = defineEmits<{
  save: [draft: DogDraft, photo: PreparedPhoto | undefined]
}>()

const name = ref(props.initial.name)
const born = ref(props.initial.born?.slice(0, 4) ?? '')
const sex = ref<string[]>(props.initial.sex === null ? [] : [props.initial.sex])
const photo = ref<PreparedPhoto>()
const preview = ref(props.photoUrl)
const nameError = ref('')
const bornError = ref('')
const photoError = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
const form = ref<HTMLFormElement | null>(null)

const chosenSex = computed<DogSex | null>(
  () => sexOptions.find((option) => option.value === sex.value[0])?.value ?? null,
)

watch(
  () => props.photoUrl,
  (url) => {
    if (!photo.value) {
      preview.value = url
    }
  },
)

async function onFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) {
    return
  }
  const prepared = await preparePhoto(file)
  if (!prepared) {
    photoError.value = 'Das Bild konnten wir nicht lesen. Versuch ein anderes Foto.'
    return
  }
  photoError.value = ''
  photo.value = prepared
  preview.value = URL.createObjectURL(new Blob([prepared.bytes], { type: prepared.mimeType }))
}

function reset(): void {
  name.value = ''
  born.value = ''
  sex.value = []
  photo.value = undefined
  preview.value = ''
}

function submit(): void {
  const trimmed = name.value.trim()
  const year = parseBirthYear(born.value, dataLayer().clock())
  nameError.value = trimmed === '' ? nameErrorText : ''
  bornError.value = year === undefined ? bornErrorText : ''
  if (trimmed === '' || year === undefined) {
    void nextTick(() => {
      form.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    })
    return
  }
  emit('save', { name: trimmed.slice(0, 80), born: year, sex: chosenSex.value }, photo.value)
}

defineExpose({ reset })
</script>

<template>
  <form
    :id="formId === '' ? undefined : formId"
    ref="form"
    class="dog-form"
    novalidate
    @submit.prevent="submit"
  >
    <div class="dog-form__photo">
      <DogAvatar :name="name === '' ? '?' : name" :photo="preview" size="lg" tone="card" />
      <div class="dog-form__photo-actions">
        <SfxButton variant="soft" @click="fileInput?.click()">Foto, wenn du magst</SfxButton>
        <p v-if="photoError !== ''" class="dog-form__photo-error" role="status">{{ photoError }}</p>
        <p v-else class="dog-form__hint">Das Foto bleibt auf diesem Gerät.</p>
      </div>
      <input
        ref="fileInput"
        class="visually-hidden"
        type="file"
        accept="image/*"
        tabindex="-1"
        aria-label="Foto auswählen"
        @change="onFile"
      />
    </div>
    <TextField v-model="name" label="Name" :error="nameError" autocomplete="off" required />
    <TextField
      v-model="born"
      :label="bornLabel"
      :hint="bornHint"
      inputmode="numeric"
      :error="bornError"
    />
    <ChipGroup v-model="sex" :options="sexOptions" label="Rüde oder Hündin" hint="Wenn du magst" />
    <slot />
    <p v-if="nameError !== '' || bornError !== ''" class="dog-form__problem" role="alert">
      Fast geschafft. {{ nameError !== '' ? nameError : bornError }}
    </p>
    <SfxButton v-if="formId === ''" type="submit" main block>{{ submitLabel }}</SfxButton>
  </form>
</template>

<style scoped>
.dog-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.dog-form__photo {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.dog-form__photo-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-1);
}

.dog-form__problem {
  font-weight: 700;
}

.dog-form__hint,
.dog-form__photo-error {
  color: var(--muted);
  font-size: 0.875rem;
}

.dog-form__photo-error {
  color: var(--leash);
  font-weight: 700;
}
</style>
