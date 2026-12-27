<script>
  // Erste Anmeldung: Initialpasswort durch ein eigenes ersetzen
  import Eingabefeld from '../komponenten/Eingabefeld.svelte';
  import { abmelden, ich, melden, profilSpeichern } from '../daten/speicher.svelte.js';
  let neu = $state('');
  let noch = $state('');
  let fehler = $state({});

  function absenden(e) {
    e.preventDefault();
    fehler = {
      neu: neu.length >= 8 ? '' : 'Das Passwort ist zu kurz. Nimm mindestens 8 Zeichen.',
      noch: neu === noch ? '' : 'Die Passwörter sind verschieden. Trage beide Male dasselbe ein.',
    };
    if (fehler.neu || fehler.noch) return;
    profilSpeichern({ passwortGeaendert: true });
    melden('Dein Passwort ist gespeichert.');
  }
</script>

<div class="stapel weit">
  <div class="stapel eng">
    <h1>Hallo {ich().name}!</h1>
    <p>Wähle ein eigenes Passwort. Das Startpasswort gilt danach nicht mehr.</p>
  </div>
  <form class="karte stapel" onsubmit={absenden} novalidate>
    <Eingabefeld name="Neues Passwort" typ="password" bind:wert={neu} hilfe="Mindestens 8 Zeichen" fehler={fehler.neu} autocomplete="new-password" />
    <Eingabefeld name="Passwort wiederholen" typ="password" bind:wert={noch} fehler={fehler.noch} autocomplete="new-password" />
    <button class="knopf breit">Passwort speichern</button>
    <button type="button" class="knopf schlicht breit" onclick={abmelden}>Abbrechen</button>
  </form>
  <p class="leise">Prototyp: Es wird nichts gespeichert. Gib kein echtes Passwort ein.</p>
</div>
