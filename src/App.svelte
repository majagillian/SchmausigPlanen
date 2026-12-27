<script>
  // Grundgerüst: wählt anhand der Adresse den passenden Screen
  import { tick, untrack } from 'svelte';
  import { gehe, route } from './router.svelte.js';
  import { ich, nochmalLaden, s, starten } from './daten/speicher.svelte.js';
  import Navigation from './komponenten/Navigation.svelte';
  import Meldung from './komponenten/Meldung.svelte';
  import Zustand from './komponenten/Zustand.svelte';
  import Login from './screens/Login.svelte';
  import PasswortAendern from './screens/PasswortAendern.svelte';
  import Beitritt from './screens/Beitritt.svelte';
  import Dashboard from './screens/Dashboard.svelte';
  import EventListe from './screens/EventListe.svelte';
  import EventFormular from './screens/EventFormular.svelte';
  import EventDetail from './screens/EventDetail.svelte';
  import Profil from './screens/Profil.svelte';

  const screens = { start: Dashboard, events: EventListe, event: EventDetail, neu: EventFormular, beitreten: Beitritt, einladung: Beitritt, profil: Profil };
  const adresse = $derived(route.teile.join('/'));
  const bearbeiten = $derived(route.teile[0] === 'event' && route.teile[2] === 'bearbeiten');
  const Screen = $derived(bearbeiten ? EventFormular : screens[route.teile[0]]);

  starten();

  // Nach dem Login zurück zur gewünschten Seite, z. B. zum Einladungslink
  let ziel = $state('start');
  $effect(() => {
    if (s.stand === 'abgemeldet' && route.teile[0] !== 'login') {
      ziel = route.teile[0] === 'beitreten' ? adresse : 'start';
      gehe('login');
    } else if (s.ich && route.teile[0] === 'login') {
      // untrack: sonst startet dieser Ablauf durch die Änderung von „ziel“ gleich noch einmal
      gehe(untrack(() => ziel));
      ziel = 'start';
    }
  });

  // Fehlermeldungen gehören zu einer Seite und verschwinden beim Wechsel
  $effect(() => {
    void adresse;
    untrack(() => {
      if (s.meldung?.art === 'fehler') s.meldung = null;
    });
  });

  // Beim Seitenwechsel: Überschrift fokussieren, damit Screenreader sie vorlesen
  let erster = true;
  $effect(() => {
    void adresse;
    if (s.stand === 'start' || s.stand === 'laden') return;
    tick().then(() => {
      const h1 = document.querySelector('main h1');
      document.title = h1 ? `${h1.textContent} – SchmausigPlanen` : 'SchmausigPlanen';
      if (!erster && h1) {
        h1.tabIndex = -1;
        h1.focus({ preventScroll: true });
      }
      erster = false;
    });
  });
</script>

<Meldung />
{#if s.beschaeftigt}<div class="fortschritt" aria-hidden="true"></div>{/if}

{#if s.stand === 'start'}
  <main class="schmal"><Zustand art="laden" /></main>
{:else if s.stand === 'abgemeldet'}
  <main class="schmal"><Login einladung={ziel.startsWith('beitreten/')} /></main>
{:else if s.stand === 'laden'}
  <main><Zustand art="laden" /></main>
{:else if s.stand === 'fehler'}
  <main>
    <h1 class="nur-vorlesen">Fehler</h1>
    <Zustand art="fehler" titel="Das konnten wir nicht laden" text="Vielleicht ist die Internetverbindung unterbrochen. Prüfe dein WLAN oder deine mobilen Daten und versuche es noch einmal.">
      <button class="knopf" onclick={nochmalLaden}>Noch einmal versuchen</button>
    </Zustand>
  </main>
{:else if !ich().passwortGeaendert || s.passwortAendern}
  <main class="schmal"><PasswortAendern /></main>
{:else}
  <Navigation />
  <main aria-busy={s.beschaeftigt}>
    {#if Screen}
      {#key adresse}<Screen teile={bearbeiten ? ['bearbeiten', route.teile[1]] : route.teile} />{/key}
    {:else}
      <h1 class="nur-vorlesen">Seite nicht gefunden</h1>
      <Zustand art="fehler" titel="Diese Seite gibt es nicht" text="Vielleicht ist der Link unvollständig. Öffne ihn noch einmal aus der Nachricht oder geh zur Startseite.">
        <a class="knopf" href="#/start">Zur Startseite</a>
      </Zustand>
    {/if}
  </main>
{/if}

<style>
  main { max-width: 960px; margin: 0 auto; padding: 14px 16px calc(var(--leiste) + 28px); }
  .schmal { max-width: 460px; padding-top: 32px; }
  @media (min-width: 700px) { main { padding: 22px 16px 56px; } }
  /* Schmaler Balken oben, während etwas gespeichert wird */
  .fortschritt { position: fixed; z-index: 40; inset: 0 0 auto; height: 4px; background: var(--akzent); transform-origin: left; animation: wachsen 1.5s ease-out both; }
  @keyframes wachsen { from { transform: scaleX(0.05); } to { transform: scaleX(0.9); } }
</style>
