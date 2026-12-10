<script setup lang="ts">
import logo from '@design/logos/funkenhund.svg'
import MediaRow from '@/ui/MediaRow.vue'
import SfxButton from '@/ui/SfxButton.vue'
import SfxCard from '@/ui/SfxCard.vue'
</script>

<template>
  <article class="willkommen">
    <img class="willkommen__logo" :src="logo" alt="" width="96" height="96" />
    <div class="willkommen__intro">
      <h1>Schön, dass ihr da seid</h1>
      <p>
        SFX Dogs sammelt die guten Momente mit deinem Hund. Auch die kleinen, die nach einem
        schweren Gassi untergehen.
      </p>
    </div>
    <SfxCard class="willkommen__points" as="div">
      <MediaRow
        title="Gute Momente festhalten"
        text="In zwanzig Sekunden nach dem Gassi."
        icon="herz"
      />
      <MediaRow title="Erste Male sammeln" text="Wie Zettel an der Wand." icon="erste-male" />
      <MediaRow
        title="Fortschritt sehen"
        text="Damals gegen heute, schwarz auf gelb."
        icon="fortschritt"
      />
    </SfxCard>
    <div class="willkommen__actions">
      <SfxButton main block to="/willkommen/hund">Los geht’s</SfxButton>
      <SfxButton variant="text" block to="/willkommen/sicherung">
        Ich habe schon eine Sicherung
      </SfxButton>
      <SfxButton variant="text" block to="/willkommen/konto">Ich habe schon ein Konto</SfxButton>
    </div>
  </article>
</template>

<style scoped>
.willkommen {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.willkommen__logo {
  align-self: center;
}

.willkommen__intro {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.willkommen__points {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.willkommen__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
</style>
