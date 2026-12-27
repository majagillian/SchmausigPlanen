<script>
  // Zeigt während der Freigabe, wer die Liste schon freigegeben hat.
  // Der Organisator kann Fehlende erinnern.
  import Symbol from './Symbol.svelte';
  import { dabei, erinnern, hatFreigegeben, istOrganisator, s, wurdeErinnert } from '../daten/speicher.svelte.js';
  import { teilen } from '../logik/teilen.js';

  let { event } = $props();
  const leute = $derived(dabei(event.id));
  const fertig = $derived(leute.filter((p) => hatFreigegeben(event.id, p.id)).length);
  const fehlen = $derived(leute.filter((p) => !hatFreigegeben(event.id, p.id) && p.id !== s.ich));
</script>

<section class="karte stapel" aria-labelledby="freigabe-titel">
  <div class="stapel eng">
    <h2 id="freigabe-titel">{fertig} von {leute.length} haben freigegeben</h2>
    <div class="balken" aria-hidden="true"><span style:width="{(fertig / leute.length) * 100}%"></span></div>
    <p>Erst wenn alle die Liste freigegeben haben, werden die Besorgungen verteilt.</p>
  </div>
  <ul>
    {#each leute as p (p.id)}
      {const ok = $derived(hatFreigegeben(event.id, p.id))}
      <li>
        <span class={["wer", { ok }]}><Symbol name={ok ? 'haken' : 'uhr'} /><span><strong>{p.name}{p.id === s.ich ? ' (du)' : ''}</strong><br />{ok ? 'Hat freigegeben' : wurdeErinnert(event.id, p.id) ? 'Fehlt noch, wurde erinnert' : 'Fehlt noch'}</span></span>
        {#if !ok && p.id !== s.ich && istOrganisator(event)}
          <button class="knopf zweit klein" onclick={() => erinnern(event, p.id)} disabled={wurdeErinnert(event.id, p.id)} aria-label="{p.name} erinnern"><Symbol name="glocke" groesse={20} />{wurdeErinnert(event.id, p.id) ? 'Erinnert' : 'Erinnern'}</button>
        {/if}
      </li>
    {/each}
  </ul>
  {#if istOrganisator(event) && fehlen.length}
    <button class="knopf schlicht" onclick={() => teilen(`Hallo ${fehlen.map((p) => p.name).join(', ')}! Bitte schaut euch die Liste für „${event.titel}“ an und gebt sie frei:`, event)}>
      <Symbol name="teilen" />Erinnerung als Nachricht teilen
    </button>
  {/if}
</section>

<style>
  .balken { height: 12px; border-radius: 6px; background: var(--linie); overflow: hidden; }
  .balken span { display: block; height: 100%; border-radius: 6px; background: var(--akzent); }
  li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 0; border-top: 1px solid var(--linie); }
  .wer { display: flex; align-items: center; gap: 12px; line-height: 1.4; }
  .wer.ok :global(svg) { color: var(--akzent); }
  button:disabled { border-color: var(--linie); color: var(--sekundaer); background: #fff; cursor: default; }
</style>
