<script setup lang="ts">
import BackBar from '@/ui/BackBar.vue'
import SfxCard from '@/ui/SfxCard.vue'
</script>

<template>
  <article class="datenschutz">
    <BackBar to="/mehr" label="Mehr" />
    <h1>Datenschutz</h1>
    <p class="datenschutz__lead">
      Kurz gesagt: Deine Einträge liegen auf deinem Gerät. Nur wenn du ein Konto anlegst, gehen sie
      verschlüsselt zu uns.
    </p>

    <SfxCard class="datenschutz__card">
      <h2>Was die App speichert</h2>
      <p>
        Hunde, gute Momente, Gassi Zähler, erste Male, Themen, Tags und Notizen. Alles liegt im
        Speicher deines Browsers auf diesem Gerät. Fotos der Hunde ebenfalls.
      </p>
    </SfxCard>
    <SfxCard class="datenschutz__card">
      <h2>Ohne Konto</h2>
      <p>
        Die App sendet nichts. Es gibt keine Analyse, keine Tracker, keine Werbung und keine
        Schriften oder Skripte von fremden Servern. Die App funktioniert ohne Netz.
      </p>
      <p>
        Beim Aufruf der Seite verarbeitet der Webserver technisch nötige Daten wie die IP Adresse,
        um die App auszuliefern.
      </p>
    </SfxCard>
    <SfxCard class="datenschutz__card">
      <h2>Mit Konto</h2>
      <p>
        Ein Konto ist freiwillig. Wir speichern dafür deine Mailadresse, um dich anzumelden (Art. 6
        Abs. 1 lit. b DSGVO). Zum Anmelden schicken wir dir einen Code per Mail. Er gilt 15 Minuten.
      </p>
      <p>
        Deine Einträge werden auf deinem Gerät verschlüsselt, bevor sie gesendet werden. Den
        Schlüssel kennen nur deine Geräte und dein Wiederherstellungscode. Wir können die Einträge
        nicht lesen. Das gilt auch für Notizen und für die Fotos deiner Hunde.
      </p>
      <p>
        Angaben zur Gesundheit deines Hundes gehen mit einem Konto genauso verschlüsselt mit. Ohne
        Konto bleiben sie auf deinem Gerät. Wir teilen sie nie, auch nicht anonym.
      </p>
      <p>
        Lesbar für uns sind nur die Art eines Eintrags, seine Kennung, der Zeitpunkt der letzten
        Änderung, ob er gelöscht ist, und die Kennung deines Geräts.
      </p>
      <p>
        Solange du angemeldet bist, liegt ein Cookie auf deinem Gerät. Es hält dich bis zu 90 Tage
        angemeldet und dient nur dazu. Andere Cookies gibt es nicht.
      </p>
      <p>
        Löschst du dein Konto, löschen wir die Mailadresse und alle Einträge auf dem Server sofort.
        Auf deinem Gerät bleibt alles, wie es ist.
      </p>
    </SfxCard>
    <SfxCard class="datenschutz__card">
      <h2>Feedback und Mini Fragen</h2>
      <p>
        Feedback sendest du selbst ab. Vorher siehst du, was gesendet wird: die Art, dein Text, die
        Version der App und, nur wenn du das willst, eine Mailadresse für die Antwort (Art. 6 Abs. 1
        lit. a DSGVO).
      </p>
      <p>
        Mini Fragen sind aus, bis du sie einschaltest. Erst dann fragt die App beim Server nach
        einer Frage. Antwortest du, speichern wir nur deine Auswahl, ohne Bezug zu dir.
      </p>
    </SfxCard>
    <SfxCard class="datenschutz__card">
      <h2>Beim Lernen helfen</h2>
      <p>
        Beim Einrichten ist das vorausgewählt und du kannst es dort gleich ausschalten. Wer die App
        schon hatte, wird auf der Startseite gefragt. Vorher wird nichts gesendet (Art. 6 Abs. 1
        lit. f DSGVO, unser Interesse an besseren Vorschlägen). Du kannst jederzeit unter Mehr
        widersprechen. Ist es an, sendet die App einmal pro Woche deine eigenen Tags zur Umgebung,
        die Namen deiner Themen, Methoden und Hilfsmittel, drei Zähler, die App Version und eine
        zufällige Kennung. Die Seite unter Mehr zeigt dir genau diese Zeilen. Einzelne Begriffe
        kannst du dort abwählen. Solange es an ist, holt die App dabei die Liste der freigegebenen
        Begriffe und zeigt sie dir als Vorschlag.
      </p>
      <p>
        Nie dabei sind Notizen, Freitexte, Gesundheit, Namen deiner Hunde, Orte, Fotos und deine
        Mailadresse. Die Kennung speichern wir nur als Prüfsumme. Wir sehen einen Begriff, sobald
        ihn ein Gerät sendet, und wie viele Geräte ihn nennen. Wir sehen nicht, von wem er kommt.
        Trag deshalb keine Namen von Menschen in Tags, Themen, Methoden oder Hilfsmittel ein, oder
        wähl solche Begriffe ab. Schaltest du es aus, löschen wir, was von dir da war. Begriffe, die
        schon in die Auswahl für alle übernommen sind, bleiben dort.
      </p>
    </SfxCard>
    <SfxCard class="datenschutz__card">
      <h2>Schutz vor Missbrauch</h2>
      <p>
        Damit niemand die Anmeldung oder das Feedback überflutet, zählt der Server Anfragen je IP
        Adresse. Dafür merkt er sich höchstens eine Stunde lang einen Kurzwert der Adresse (Art. 6
        Abs. 1 lit. f DSGVO).
      </p>
    </SfxCard>
    <SfxCard class="datenschutz__card">
      <h2>Wo die Daten liegen</h2>
      <p>
        Server und Mailversand laufen bei der netcup GmbH in Deutschland. Mit netcup besteht ein
        Vertrag zur Auftragsverarbeitung. Weitere Empfänger gibt es nicht.
      </p>
    </SfxCard>
    <SfxCard class="datenschutz__card">
      <h2>Deine Daten mitnehmen oder löschen</h2>
      <p>
        Unter „Sichern und Wiederherstellen“ bekommst du alle Einträge als Datei. Löschst du die
        Daten der Website in deinem Browser, ist auf diesem Gerät alles weg. Erstelle vorher eine
        Sicherung, wenn du etwas behalten willst. Dein Konto löschst du unter „Konto“.
      </p>
    </SfxCard>
    <SfxCard class="datenschutz__card">
      <h2>Deine Rechte</h2>
      <p>
        Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und
        Datenübertragbarkeit. Eine Einwilligung kannst du jederzeit widerrufen. Du kannst dich
        außerdem bei einer Aufsichtsbehörde für Datenschutz beschweren.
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
