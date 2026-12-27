<script>
  // Erste Anmeldung: Name festlegen und Startpasswort ersetzen. Später: nur Passwort ändern.
  import Eingabefeld from '../komponenten/Eingabefeld.svelte';
  import Symbol from '../komponenten/Symbol.svelte';
  import { abmelden, ich, passwortSpeichern, s } from '../daten/speicher.svelte.js';
  const erstes = !ich().passwortGeaendert;
  let name = $state(ich().name);
  let neu = $state('');
  let noch = $state('');
  let fehler = $state({});
  let laeuft = $state(false);

  async function absenden(e) {
    e.preventDefault();
    if (laeuft) return;
    fehler = {
      name: name.trim() ? '' : 'Dein Name fehlt. Trage ein, wie deine Freunde dich nennen.',
      neu: neu.length >= 8 ? '' : 'Das Passwort ist zu kurz. Nimm mindestens 8 Zeichen.',
      noch: neu === noch ? '' : 'Die Passwörter sind verschieden. Trage beide Male dasselbe ein.',
    };
    if (fehler.name || fehler.neu || fehler.noch) return;
    laeuft = true;
    fehler = { neu: await passwortSpeichern(neu, name.trim()) };
    laeuft = false;
  }
</script>

<div class="stapel weit">
  <div class="stapel eng">
    <h1>{erstes ? 'Willkommen!' : 'Passwort ändern'}</h1>
    {#if erstes}<p>Sag uns, wie du heißt, und wähle ein eigenes Passwort. Das Startpasswort gilt danach nicht mehr.</p>{/if}
  </div>
  <form class="karte stapel" onsubmit={absenden} novalidate>
    {#if erstes}
      <Eingabefeld name="Dein Name" bind:wert={name} hilfe="So sehen dich deine Freunde" fehler={fehler.name} autocomplete="given-name" maxlength="60" />
    {/if}
    <Eingabefeld name="Neues Passwort" typ="password" bind:wert={neu} hilfe="Mindestens 8 Zeichen" fehler={fehler.neu} autocomplete="new-password" />
    <Eingabefeld name="Passwort wiederholen" typ="password" bind:wert={noch} fehler={fehler.noch} autocomplete="new-password" />
    <button class="knopf breit" aria-disabled={laeuft}>{laeuft ? 'Einen Moment …' : 'Speichern'}</button>
    <button type="button" class="knopf schlicht breit" onclick={() => (erstes ? abmelden() : (s.passwortAendern = false))}>Abbrechen</button>
  </form>
  {#if erstes}<p class="hinweis"><Symbol name="info" /><span>Danach kannst du im Profil angeben, wie du dich ernährst und was du nicht verträgst.</span></p>{/if}
</div>
