<script>
  // Handy: Tab-Leiste unten. Ab 700 px Breite: Hamburger-Menü oben.
  import Symbol from './Symbol.svelte';
  import { abmelden, ich } from '../daten/speicher.svelte.js';
  import { gehe, route } from '../router.svelte.js';

  const punkte = [
    { ziel: 'start', name: 'Start', symbol: 'start' },
    { ziel: 'events', name: 'Events', symbol: 'kalender' },
    { ziel: 'profil', name: 'Profil', symbol: 'profil' },
  ];
  let offen = $state(false);
  let menueKnopf = $state();
  const aktiv = $derived(['event', 'neu', 'events'].includes(route.teile[0]) ? 'events' : route.teile[0]);

  function taste(e) {
    if (e.key === 'Escape' && offen) {
      offen = false;
      menueKnopf.focus();
    }
  }
</script>

<svelte:window onkeydown={taste} onhashchange={() => (offen = false)} />

<header>
  <a class="marke" href="#/start"><span><Symbol name="raclette" groesse={24} /></span>SchmausigPlanen</a>
  <button class="menueknopf" bind:this={menueKnopf} aria-expanded={offen} aria-controls="hauptmenue" onclick={() => (offen = !offen)}>
    <Symbol name={offen ? 'zu' : 'menue'} /> Menü
  </button>
  {#if offen}
    <nav id="hauptmenue" class="menue" aria-label="Hauptmenü">
      <p class="leise">Angemeldet als {ich()?.name}</p>
      {#each punkte as p}
        <a href="#/{p.ziel}" aria-current={aktiv === p.ziel ? 'page' : undefined} onclick={() => (offen = false)}><Symbol name={p.symbol} />{p.name}</a>
      {/each}
      <button onclick={() => { offen = false; abmelden(); gehe('login'); }}><Symbol name="zurueck" />Abmelden</button>
    </nav>
  {/if}
</header>

<nav class="tabs" aria-label="Hauptnavigation">
  {#each punkte as p}
    <a href="#/{p.ziel}" aria-current={aktiv === p.ziel ? 'page' : undefined}><span><Symbol name={p.symbol} groesse={24} /></span>{p.name}</a>
  {/each}
</nav>

<style>
  header { position: relative; display: flex; justify-content: space-between; align-items: center; max-width: 960px; margin: 0 auto; padding: 14px 16px 6px; }
  .marke { display: flex; align-items: center; gap: 10px; min-height: 44px; font: 600 1.2rem 'Fredoka', sans-serif; color: var(--text); text-decoration: none; }
  .marke span { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 12px; background: var(--primaer); color: #fff; }
  .menueknopf, .menue { display: none; }
  .tabs { position: fixed; inset: auto 0 0; z-index: 10; height: var(--leiste); display: grid; grid-template-columns: repeat(3, 1fr); background: #fff; border-top: 1px solid var(--linie); }
  .tabs a { display: grid; justify-items: center; align-content: center; gap: 2px; color: var(--sekundaer); text-decoration: none; font-size: 0.875rem; font-weight: 600; }
  .tabs span { display: grid; place-items: center; width: 60px; height: 32px; border-radius: 16px; }
  .tabs [aria-current] { color: var(--primaer); }
  .tabs [aria-current] span { background: var(--primaer-hell); }
  .tabs a:focus-visible { outline-offset: -4px; }

  @media (min-width: 700px) {
    .tabs { display: none; }
    .menueknopf { display: inline-flex; align-items: center; gap: 8px; min-height: 48px; padding: 8px 16px; border: 1px solid var(--linie-feld); border-radius: 14px; background: #fff; font-weight: 600; }
    .menue { position: absolute; z-index: 20; top: 72px; right: 16px; width: 270px; display: grid; gap: 4px; padding: 14px; background: #fff; border: 1px solid var(--linie); border-radius: 18px; box-shadow: 0 12px 36px rgb(41 37 36 / 0.18); }
    .menue p { padding: 2px 12px 8px; }
    .menue a, .menue button { display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 8px 12px; border: 0; border-radius: 12px; background: none; color: var(--text); text-decoration: none; font-weight: 600; text-align: left; }
    .menue a:hover, .menue button:hover, .menue [aria-current] { background: var(--primaer-hell); }
    .menue [aria-current] { color: var(--primaer); }
  }
</style>
