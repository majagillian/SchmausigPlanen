<script>
  import Eingabefeld from '../komponenten/Eingabefeld.svelte';
  import Symbol from '../komponenten/Symbol.svelte';
  import { anmelden } from '../daten/speicher.svelte.js';
  let { einladung = false } = $props();
  let email = $state('lena@example.org');
  let passwort = $state('beispiel');
  let fehler = $state('');

  function absenden(e) {
    e.preventDefault();
    if (!email.trim() || !passwort) fehler = 'Es fehlt etwas. Trage E-Mail-Adresse und Passwort ein.';
    else if (!anmelden(email)) fehler = 'E-Mail-Adresse oder Passwort stimmt nicht. Prüfe beides und versuche es noch einmal.';
  }
</script>

<div class="stapel weit">
  <div class="kopf">
    <span class="logo"><Symbol name="raclette" groesse={56} /></span>
    <h1>SchmausigPlanen</h1>
    <p>{einladung ? 'Du wurdest eingeladen. Melde dich an, dann geht es direkt zum Event.' : 'Gemeinsam essen, fair aufteilen.'}</p>
  </div>
  <form class="karte stapel" onsubmit={absenden} novalidate>
    {#if fehler}<p class="hinweis" role="alert"><Symbol name="warnung" /><span>{fehler}</span></p>{/if}
    <Eingabefeld name="E-Mail-Adresse" typ="email" bind:wert={email} autocomplete="username" />
    <Eingabefeld name="Passwort" typ="password" bind:wert={passwort} autocomplete="current-password" />
    <button class="knopf breit">Anmelden</button>
  </form>
  <div class="stapel eng">
    <p><strong>Noch kein Konto oder Passwort vergessen?</strong> Frag die Person, die dich eingeladen hat.</p>
    <p class="leise">Prototyp: Das Passwort wird nicht geprüft. Gib hier kein echtes ein. Erste Anmeldung ansehen: jonas@example.org</p>
  </div>
</div>

<style>
  .kopf { display: grid; justify-items: center; gap: 10px; text-align: center; }
  .logo { display: grid; place-items: center; width: 104px; height: 104px; border-radius: 34px; background: var(--primaer); color: #fff; }
</style>
