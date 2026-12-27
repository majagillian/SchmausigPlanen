<script>
  import Symbol from './Symbol.svelte';
  import { mengeText } from '../logik/format.js';
  import { austragen, besorgtSetzen, darfBearbeiten, istOrganisator, person, s, uebernehmen } from '../daten/speicher.svelte.js';

  let { event, position: p, bearbeiten, zuweisen } = $props();
  const meine = $derived(p.verantwortlich === s.ich);
  const kritisch = $derived(p.allergene.filter((a) => event.allergien.some((x) => x.name === a)));
  // Zeigt nur, was sich wirklich geändert hat
  const vorher = $derived(
    [p.vorherName !== p.name && p.vorherName, (p.vorherMenge !== p.menge || p.vorherEinheit !== p.einheit) && mengeText(p.vorherMenge, p.vorherEinheit)].filter(Boolean).join(', ')
  );
  const kennzeichen = { vegan: 'Vegan', vegetarisch: 'Vegetarisch', fleisch: 'Mit Fleisch', fisch: 'Mit Fisch' };
</script>

<li class={{ meine }}>
  <div class="kopf">
    <div>
      <h4>{p.name}</h4>
      <p class="menge">{mengeText(p.menge, p.einheit)}</p>
    </div>
    {#if darfBearbeiten(event, p)}
      <button class="stift" aria-label="{p.name} bearbeiten" onclick={() => bearbeiten(p)}><Symbol name="stift" /></button>
    {/if}
  </div>

  {#if p.kennzeichen || p.allergene.length || p.hinweis}
    <p class="infos">
      {#if p.kennzeichen}<span>{#if p.kennzeichen === 'vegan' || p.kennzeichen === 'vegetarisch'}<Symbol name="blatt" groesse={17} />{/if}{kennzeichen[p.kennzeichen]}</span>{/if}
      {#if p.allergene.length}<span>Enthält meist: {p.allergene.join(', ')}</span>{/if}
      {#if p.hinweis}<span>{p.hinweis}</span>{/if}
    </p>
  {/if}
  {#if kritisch.length}
    <p class="marke"><Symbol name="warnung" groesse={18} />Allergie in der Runde: {kritisch.join(', ')}</p>
  {/if}
  {#if p.mengeNeu && meine}<p class="marke"><Symbol name="info" groesse={18} />Die Position wurde geändert, bitte prüfen.</p>{/if}
  {#if p.geaendertVon}
    <p class="marke"><Symbol name="stift" groesse={18} /><span>{p.spaeterGeaendert ? 'Nach der Freigabe geändert' : 'Geändert'} von {p.geaendertVon === s.ich ? 'dir' : person(p.geaendertVon).name}{vorher ? `, vorher: ${vorher}` : ''}</span></p>
  {:else if p.spaeterGeaendert}<p class="marke"><Symbol name="info" groesse={18} />Nach der Freigabe geändert</p>{/if}

  {#if event.status === 'verteilung'}
    <div class="fuss">
      {#if p.verantwortlich}
        <span class="status vergeben"><Symbol name={p.besorgt ? 'haken' : 'korb'} groesse={20} />{meine ? 'Du' : person(p.verantwortlich).name}{p.besorgt ? ' – besorgt' : meine ? ' bringst das mit' : ' bringt das mit'}</span>
      {:else}
        <span class="status"><Symbol name="offen" groesse={20} />Noch offen</span>
      {/if}
      <div class="reihe">
        {#if !p.verantwortlich}
          {#if istOrganisator(event)}<button class="knopf klein schlicht" onclick={() => zuweisen(p)} aria-label="{p.name} zuweisen">Zuweisen</button>{/if}
          <button class="knopf klein" onclick={() => uebernehmen(p)} aria-label="{p.name} übernehmen">Übernehmen</button>
        {:else if meine}
          {#if !p.besorgt}<button class="knopf klein schlicht" onclick={() => austragen(p)} aria-label="Bei {p.name} austragen">Austragen</button>{/if}
          <label class="chip"><input type="checkbox" checked={p.besorgt} onchange={(e) => besorgtSetzen(p, e.target.checked)} aria-label="{p.name} besorgt" /><span class="haken"><Symbol name="haken" groesse={18} /></span>Besorgt</label>
        {:else if istOrganisator(event) && !p.besorgt}
          <button class="knopf klein schlicht" onclick={() => austragen(p)} aria-label="{person(p.verantwortlich).name} bei {p.name} austragen">Austragen</button>
        {/if}
      </div>
    </div>
  {/if}
</li>

<style>
  li { display: grid; gap: 8px; padding: 14px 16px; }
  li + :global(li) { border-top: 1px solid var(--linie); }
  li.meine { background: var(--akzent-hell); }
  .kopf { display: flex; justify-content: space-between; gap: 10px; }
  h4 { margin: 0; font: 600 1rem/1.35 'Open Sans', sans-serif; }
  .menge { font: 500 1.15rem/1.4 'Fredoka', sans-serif; color: var(--primaer); }
  .stift { flex: none; display: grid; place-items: center; width: 44px; height: 44px; margin: -6px -8px 0 0; border: 0; border-radius: 12px; background: none; color: var(--primaer); }
  .stift:hover { background: var(--primaer-hell); }
  .infos { display: flex; flex-wrap: wrap; gap: 2px 14px; color: #57534e; font-size: 0.9375rem; }
  .infos span { display: inline-flex; align-items: center; gap: 5px; }
  .infos :global(svg) { color: var(--akzent); }
  .marke { display: flex; align-items: center; gap: 6px; font-weight: 600; font-size: 0.9375rem; color: var(--primaer-dunkel); }
  .fuss { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; }
  .fuss .reihe { margin-left: auto; }
  .status { display: inline-flex; align-items: center; gap: 7px; }
  .vergeben { font-weight: 600; }
  .vergeben :global(svg) { color: var(--akzent); }
</style>
