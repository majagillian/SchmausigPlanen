<script>
  import Eingabefeld from '../komponenten/Eingabefeld.svelte';
  import Symbol from '../komponenten/Symbol.svelte';
  import { anmelden } from '../daten/speicher.svelte.js';
  let { einladung = false } = $props();
  let benutzername = $state('');
  let passwort = $state('');
  let fehler = $state('');
  let laeuft = $state(false);

  async function absenden(e) {
    e.preventDefault();
    if (laeuft) return;
    fehler = '';
    if (!benutzername.trim() || !passwort) {
      fehler = 'Es fehlt etwas. Trage Benutzername und Passwort ein.';
      return;
    }
    laeuft = true;
    fehler = await anmelden(benutzername, passwort);
    laeuft = false;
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
    <Eingabefeld name="Benutzername" bind:wert={benutzername} autocomplete="username" autocapitalize="none" spellcheck="false" />
    <Eingabefeld name="Passwort" typ="password" bind:wert={passwort} autocomplete="current-password" />
    <button class="knopf breit" aria-disabled={laeuft}>{laeuft ? 'Einen Moment …' : 'Anmelden'}</button>
  </form>
  <p><strong>Noch kein Konto oder Passwort vergessen?</strong> Frag die Person, die dich eingeladen hat.</p>
</div>

<style>
  .kopf { display: grid; justify-items: center; gap: 10px; text-align: center; }
  .logo { display: grid; place-items: center; width: 104px; height: 104px; border-radius: 34px; background: var(--primaer); color: #fff; }
</style>
