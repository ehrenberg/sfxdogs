<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDogsStore } from '@/features/hunde/store'
import InfoBanner from '@/ui/InfoBanner.vue'
import SfxButton from '@/ui/SfxButton.vue'
import { errorText } from '../domain/accountText'
import { useAccountStore } from '../store'

const account = useAccountStore()
const dogs = useDogsStore()
const route = useRoute()
const router = useRouter()
const message = ref('')
const accountPath = ref('/willkommen/konto')

onMounted(async () => {
  accountPath.value = (await dogs.hasAnyDog()) ? '/mehr/konto' : '/willkommen/konto'
  const token = new URLSearchParams(route.hash.slice(1)).get('token') ?? ''
  if (token === '') {
    message.value =
      'In diesem Link fehlt der Schlüssel zur Anmeldung. Fordere einfach einen neuen an.'
    return
  }
  try {
    await account.verifyToken(token)
    await router.replace(accountPath.value)
  } catch (error) {
    message.value = errorText(error)
  }
})
</script>

<template>
  <article class="bestaetigen">
    <h1>Anmeldung</h1>
    <div role="status">
      <p v-if="message === ''">Einen Moment, wir melden dich an.</p>
      <InfoBanner v-else>{{ message }}</InfoBanner>
    </div>
    <SfxButton v-if="message !== ''" block :to="accountPath">Zur Anmeldung</SfxButton>
  </article>
</template>

<style scoped>
.bestaetigen {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
</style>
