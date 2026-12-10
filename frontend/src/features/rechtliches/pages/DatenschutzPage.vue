<script setup lang="ts">
import BackBar from '@/ui/BackBar.vue'
import SfxCard from '@/ui/SfxCard.vue'
</script>

<template>
  <article class="datenschutz">
    <BackBar to="/mehr" label="Mehr" />
    <h1>Datenschutz</h1>
    <p class="datenschutz__lead">Kurz gesagt: Deine Einträge bleiben auf deinem Gerät.</p>

    <SfxCard class="datenschutz__card">
      <h2>Was die App speichert</h2>
      <p>
        Hunde, gute Momente, Gassi Zähler, erste Male, Themen, Tags und Notizen. Alles liegt im
        Speicher deines Browsers auf diesem Gerät. Fotos der Hunde ebenfalls.
      </p>
    </SfxCard>
    <SfxCard class="datenschutz__card">
      <h2>Was die App sendet</h2>
      <p>
        Nichts. Es gibt in dieser Version kein Konto, keine Analyse, keine Tracker, keine Werbung
        und keine Schriften oder Skripte von fremden Servern. Die App funktioniert ohne Netz.
      </p>
      <p>
        Beim Aufruf der Seite verarbeitet der Webserver technisch nötige Daten wie die IP Adresse,
        um die App auszuliefern.
      </p>
    </SfxCard>
    <SfxCard class="datenschutz__card">
      <h2>Deine Daten mitnehmen oder löschen</h2>
      <p>
        Unter „Sichern und Wiederherstellen“ bekommst du alle Einträge als Datei. Löschst du die
        Daten der Website in deinem Browser, ist alles weg. Erstelle vorher eine Sicherung, wenn du
        etwas behalten willst.
      </p>
    </SfxCard>
    <SfxCard class="datenschutz__card">
      <h2>Wer dahinter steht</h2>
      <p>
        Verantwortlich ist der Betreiber aus dem
        <a href="https://bastianswelt.de/impressum" rel="noopener">Impressum</a>. Dort findest du
        auch den Kontakt für Fragen zum Datenschutz.
      </p>
    </SfxCard>
  </article>
</template>

<style scoped>
.datenschutz,
.datenschutz__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.datenschutz {
  gap: var(--space-4);
}

.datenschutz__lead {
  font-weight: 700;
}

.datenschutz__card h2 {
  font-size: 1.25rem;
}

.datenschutz a {
  color: var(--dusk);
  font-weight: 700;
}
</style>
