<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { dataLayer } from '@/app/dataLayer'
import { useDogsStore } from '@/features/hunde/store'
import BackBar from '@/ui/BackBar.vue'
import CheckRow from '@/ui/CheckRow.vue'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import InfoBanner from '@/ui/InfoBanner.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxCard from '@/ui/SfxCard.vue'
import TextField from '@/ui/TextField.vue'
import { errorText, lastSyncText, pendingText, syncProblemText } from '../domain/accountText'
import { useAccountStore } from '../store'

const account = useAccountStore()
const dogs = useDogsStore()
const route = useRoute()

const step = ref<'email' | 'code'>('email')
const email = ref('')
const code = ref('')
const recoveryCode = ref('')
const saved = ref(false)
const unlockCode = ref('')
const message = ref('')
const copied = ref(false)
const confirmDelete = ref(false)

const onboarding = computed(() => route.meta.onboarding === true)
const backTarget = computed(() => (onboarding.value ? '/willkommen' : '/mehr'))
const lastSync = computed(() => lastSyncText(account.state.lastSyncAt, dataLayer().clock()))
const problem = computed(() => syncProblemText(account.syncProblem))

watch(
  () => account.status,
  (status) => {
    message.value = ''
    if (status === 'needsKey' && recoveryCode.value === '') {
      recoveryCode.value = account.newRecoveryCode()
    }
    if (status === 'signedOut') {
      step.value = 'email'
      code.value = ''
      recoveryCode.value = ''
      saved.value = false
      unlockCode.value = ''
    }
  },
  { immediate: true },
)

async function attempt(action: () => Promise<unknown>): Promise<boolean> {
  message.value = ''
  try {
    await action()
    return true
  } catch (error) {
    message.value = errorText(error)
    return false
  }
}

async function sendCode(): Promise<void> {
  if (await attempt(() => account.requestCode(email.value))) {
    step.value = 'code'
  }
}

async function signIn(): Promise<void> {
  await attempt(() => account.verifyCode(email.value, code.value))
}

async function copyCode(): Promise<void> {
  copied.value = await attempt(() => navigator.clipboard.writeText(recoveryCode.value))
}

async function createKey(): Promise<void> {
  if (!saved.value) {
    message.value = 'Bestätige erst, dass du den Code gesichert hast.'
    return
  }
  await attempt(() => account.setUpKey(recoveryCode.value))
}

async function unlock(): Promise<void> {
  await attempt(() => account.unlock(unlockCode.value))
}

async function logout(): Promise<void> {
  await attempt(() => account.logout())
}

async function deleteAccount(): Promise<void> {
  await attempt(() => account.deleteAccount())
}
</script>

<template>
  <article class="konto">
    <BackBar :to="backTarget" :label="onboarding ? 'Willkommen' : 'Mehr'" />
    <h1>Konto</h1>

    <template v-if="account.status === 'signedOut'">
      <SfxCard class="konto__card">
        <h2>Wozu ein Konto</h2>
        <p>
          Mit einem Konto liegen deine Einträge zusätzlich verschlüsselt auf unserem Server. So
          kommst du auf ein zweites Gerät und verlierst nichts, wenn das Handy kaputtgeht. Die App
          geht auch ohne Konto vollständig.
        </p>
      </SfxCard>
      <SfxCard class="konto__card">
        <h2>Das wird gesendet</h2>
        <ul class="konto__list">
          <li>Deine Mailadresse, damit wir dir den Code schicken können.</li>
          <li>
            Alle Einträge von diesem Gerät. Sie werden auf dem Gerät verschlüsselt. Wir können sie
            nicht lesen.
          </li>
          <li>
            Lesbar für den Server sind nur die Art eines Eintrags, seine Kennung, der Zeitpunkt der
            letzten Änderung und die Kennung deines Geräts.
          </li>
          <li>Fotos der Hunde gehen mit, verkleinert und genauso verschlüsselt.</li>
          <li>Einträge zur Gesundheit gehen mit, genauso verschlüsselt.</li>
        </ul>
      </SfxCard>

      <form v-if="step === 'email'" class="konto__card" novalidate @submit.prevent="sendCode">
        <TextField
          v-model="email"
          label="Deine Mailadresse"
          type="email"
          inputmode="email"
          autocomplete="email"
        />
        <SfxButton type="submit" block>Code schicken</SfxButton>
      </form>
      <form v-else class="konto__card" novalidate @submit.prevent="signIn">
        <p>Wir haben dir einen Code an {{ email }} geschickt. Er gilt 15 Minuten.</p>
        <TextField
          v-model="code"
          label="Code aus der Mail"
          inputmode="numeric"
          autocomplete="one-time-code"
        />
        <SfxButton type="submit" block>Anmelden</SfxButton>
        <SfxButton variant="text" block @click="step = 'email'">Andere Adresse nehmen</SfxButton>
      </form>
    </template>

    <template v-else-if="account.status === 'needsKey'">
      <SfxCard class="konto__card">
        <h2>Dein Wiederherstellungscode</h2>
        <p>
          Mit diesem Code werden deine Einträge verschlüsselt. Schreib ihn auf oder leg ihn in
          deinen Passwortmanager.
        </p>
        <p class="konto__code" translate="no">{{ recoveryCode }}</p>
        <SfxButton variant="ghost" block @click="copyCode">Code kopieren</SfxButton>
        <p>
          Wenn du den Code und alle deine Geräte verlierst, kann niemand deine Einträge auf dem
          Server wiederherstellen. Auch wir nicht.
        </p>
        <CheckRow v-model="saved" label="Ich habe den Code gesichert" />
        <SfxButton block @click="createKey">Weiter</SfxButton>
      </SfxCard>
      <SfxButton variant="text" block @click="logout">Abmelden</SfxButton>
    </template>

    <template v-else-if="account.status === 'locked'">
      <form class="konto__card" novalidate @submit.prevent="unlock">
        <h2>Gib deinen Wiederherstellungscode ein</h2>
        <p>
          Du hast ihn beim Anlegen des Kontos bekommen. Ohne ihn können wir deine Einträge auf
          diesem Gerät nicht entschlüsseln.
        </p>
        <TextField v-model="unlockCode" label="Wiederherstellungscode" autocomplete="off" />
        <SfxButton type="submit" block>Entsperren</SfxButton>
      </form>
      <SfxButton variant="text" block @click="logout">Abmelden</SfxButton>
    </template>

    <template v-else>
      <SfxCard class="konto__card">
        <h2>Angemeldet</h2>
        <p>{{ account.state.email }}</p>
        <div class="konto__meta" aria-live="polite">
          <p>{{ account.syncing ? 'Abgleich läuft' : lastSync }}</p>
          <p>{{ pendingText(account.pending) }}</p>
        </div>
        <SfxButton block @click="account.syncNow">Jetzt abgleichen</SfxButton>
        <template v-if="onboarding && !account.syncing">
          <SfxButton v-if="dogs.dogs.length > 0" variant="soft" block to="/">
            Weiter zu Heute
          </SfxButton>
          <SfxButton v-else variant="soft" block to="/willkommen/hund">
            Jetzt deinen Hund anlegen
          </SfxButton>
        </template>
      </SfxCard>
      <SfxButton variant="ghost" block @click="logout">Abmelden</SfxButton>
      <SfxButton variant="text" block @click="confirmDelete = true">Konto löschen</SfxButton>
    </template>

    <div role="status">
      <InfoBanner v-if="message !== ''">{{ message }}</InfoBanner>
      <InfoBanner v-else-if="copied && account.status === 'needsKey'" icon="haken">
        Der Code liegt in der Zwischenablage.
      </InfoBanner>
      <InfoBanner v-else-if="problem !== '' && account.status === 'ready'" icon="offline">
        {{ problem }}
      </InfoBanner>
    </div>

    <ConfirmDialog
      v-model:open="confirmDelete"
      title="Konto löschen?"
      text="Deine Einträge auf dem Server werden sofort gelöscht. Auf diesem Gerät bleibt alles, wie es ist."
      confirm-label="Konto löschen"
      @confirm="deleteAccount"
    />
  </article>
</template>

<style scoped>
.konto,
.konto__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.konto {
  gap: var(--space-4);
}

.konto__card h2 {
  font-size: 1.25rem;
}

.konto__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-left: var(--space-5);
  list-style: disc;
}

.konto__code {
  padding: var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--dusk-soft);
  font-size: 1.125rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.06em;
  line-height: 1.6;
  text-align: center;
  user-select: all;
}

.konto__meta {
  color: var(--muted);
  font-size: 0.875rem;
  font-weight: 700;
}
</style>
