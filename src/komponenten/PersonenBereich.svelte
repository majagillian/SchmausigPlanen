<script>
  // Wer ist dabei, wer ist eingeladen, welche Ernährung – plus Einladen für den Organisator
  import Symbol from './Symbol.svelte';
  import Dialog from './Dialog.svelte';
  import { ernaehrungName } from '../logik/richtwerte.js';
  import { plural } from '../logik/format.js';
  import { einladungsLink, kopieren, teilen } from '../logik/teilen.js';
  import { abweichungen, abweichungenUebernehmen, dabei, eingeladen, einladen, istOrganisator, linkErneuern, mitgliedschaft, s } from '../daten/speicher.svelte.js';

  let { event } = $props();
  let auswahlOffen = $state(false);
  let auswahl = $state([]);
  const orga = $derived(istOrganisator(event));
  const leute = $derived(dabei(event.id));
  const wartend = $derived(eingeladen(event.id));
  const frei = $derived(s.personen.filter((p) => !mitgliedschaft(event.id, p.id)));
  const anders = $derived(orga ? abweichungen(event) : []);
  const summen = $derived([
    ...['vegetarisch', 'vegan', 'pesketarisch'].filter((a) => event.ernaehrung[a]).map((a) => `${event.ernaehrung[a]} × ${a}`),
    ...event.allergien.map((a) => `${a.anzahl} × Allergie: ${a.name}`),
  ]);
  const angaben = (p) => (p.einwilligung ? [ernaehrungName(p.ernaehrung), p.allergien.length ? `Allergie: ${p.allergien.join(', ')}` : 'keine Allergien'].join(', ') : 'Noch keine Angaben zur Ernährung');
</script>

<div class="stapel weit">
  {#if orga}
    <section class="stapel">
      <h2>Einladen</h2>
      <button class="knopf" onclick={() => { auswahl = []; auswahlOffen = true; }}><Symbol name="plus" />Personen auswählen</button>
      <div class="karte stapel eng">
        <h3>Oder per Link</h3>
        <p>Der Link funktioniert nur für Personen, die schon ein Konto haben.</p>
        <p class="link">{einladungsLink(event)}</p>
        <div class="reihe">
          <button class="knopf zweit klein" onclick={() => teilen(`Du bist eingeladen: ${event.titel}. Hier kannst du beitreten:`, event)}><Symbol name="teilen" groesse={20} />Teilen</button>
          <button class="knopf zweit klein" onclick={() => kopieren(einladungsLink(event))}><Symbol name="link" groesse={20} />Kopieren</button>
          <button class="knopf schlicht klein" onclick={() => linkErneuern(event)}>Link erneuern</button>
        </div>
      </div>
    </section>
  {/if}

  <section class="stapel eng">
    <h2>{leute.length} von {event.unterstuetzer} dabei</h2>
    <ul class="karte liste">
      {#each leute as p (p.id)}
        <li>
          <span class="kreis" aria-hidden="true">{p.name[0]}</span>
          <span><strong>{p.name}{p.id === s.ich ? ' (du)' : ''}</strong>{#if p.id === event.organisator}<span class="leise">, organisiert</span>{/if}
            {#if orga}<br /><span class="zusatz">{angaben(p)}</span>{/if}</span>
        </li>
      {/each}
      {#each wartend as p (p.id)}
        <li><span class="kreis leer" aria-hidden="true">{p.name[0]}</span><span><strong>{p.name}</strong><br /><span class="zusatz">Eingeladen, Antwort steht aus</span></span></li>
      {/each}
    </ul>
  </section>

  <section class="stapel eng">
    <h2>Ernährung und Allergien</h2>
    {#if anders.length}
      <div class="hinweis">
        <Symbol name="info" />
        <div class="inhalt">
          <p><strong>Die Profile weichen von deinen Zahlen ab.</strong></p>
          <ul>{#each anders as a}<li>{a.typ === 'allergie' ? `Allergie ${a.name}` : a.name}: laut Profilen {a.ist}, geplant {a.geplant}</li>{/each}</ul>
          <button class="knopf klein" onclick={() => abweichungenUebernehmen(event)}>Zahlen übernehmen</button>
        </div>
      </div>
    {/if}
    <div class="karte stapel eng">
      <p><strong>{plural(event.gaeste, 'Gast', 'Gäste')}</strong></p>
      {#if summen.length}<ul>{#each summen as t}<li>{t}</li>{/each}</ul>{:else}<p>Keine besonderen Angaben.</p>{/if}
      <p class="leise">{orga ? 'Namen zu den Angaben siehst nur du.' : 'Welche Person was angegeben hat, sieht nur die organisierende Person.'}</p>
    </div>
  </section>
</div>

{#if auswahlOffen}
  <Dialog titel="Wen möchtest du einladen?" schliessen={() => (auswahlOffen = false)}>
    {#if frei.length}
      <form class="stapel" onsubmit={async (e) => { e.preventDefault(); if (await einladen(event.id, [...auswahl])) auswahlOffen = false; }}>
        <p>Diese Personen haben schon ein Konto.</p>
        <div class="chips">
          {#each frei as p (p.id)}
            <label class="chip"><input type="checkbox" value={p.id} bind:group={auswahl} />{p.name}<span class="haken"><Symbol name="haken" groesse={18} /></span></label>
          {/each}
        </div>
        {#if auswahl.length}<button class="knopf breit">{plural(auswahl.length, 'Person', 'Personen')} einladen</button>{:else}<p class="leise">Tippe mindestens einen Namen an.</p>{/if}
      </form>
    {:else}
      <p>Alle Personen mit Konto sind schon dabei oder eingeladen.</p>
    {/if}
  </Dialog>
{/if}

<style>
  .link { padding: 10px 14px; border-radius: 10px; background: var(--hintergrund); overflow-wrap: anywhere; user-select: all; }
  .liste { padding: 4px 18px; }
  .liste li { display: flex; align-items: center; gap: 14px; padding: 12px 0; line-height: 1.4; }
  .liste li + li { border-top: 1px solid var(--linie); }
  .kreis { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 15px; background: var(--primaer); color: #fff; font: 600 1.15rem 'Fredoka', sans-serif; }
  .kreis.leer { background: #fff; color: var(--sekundaer); border: 2px dashed var(--sekundaer); }
  .zusatz { font-size: 0.9375rem; color: #57534e; }
</style>
