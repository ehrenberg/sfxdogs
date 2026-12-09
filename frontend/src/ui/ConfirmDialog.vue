<script setup lang="ts">
import { useId } from 'vue'
import SfxButton from './SfxButton.vue'
import SfxSheet from './SfxSheet.vue'

withDefaults(
  defineProps<{
    title: string
    text: string
    confirmLabel: string
    cancelLabel?: string
  }>(),
  { cancelLabel: 'Abbrechen' },
)

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()

const open = defineModel<boolean>('open', { required: true })
const textId = useId()

function confirm(): void {
  open.value = false
  emit('confirm')
}

function cancel(): void {
  open.value = false
  emit('cancel')
}
</script>

<template>
  <SfxSheet
    v-model:open="open"
    :title="title"
    :close-label="cancelLabel"
    role="alertdialog"
    :described-by="textId"
    @close="emit('cancel')"
  >
    <p :id="textId" class="confirm-dialog__text">{{ text }}</p>
    <slot />
    <template #footer>
      <SfxButton main block @click="confirm">{{ confirmLabel }}</SfxButton>
      <SfxButton variant="text" block data-autofocus @click="cancel">{{ cancelLabel }}</SfxButton>
    </template>
  </SfxSheet>
</template>

<style scoped>
.confirm-dialog__text {
  max-width: 40ch;
}
</style>
