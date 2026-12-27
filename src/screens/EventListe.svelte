<script>
  import EventKarte from '../komponenten/EventKarte.svelte';
  import Symbol from '../komponenten/Symbol.svelte';
  import Zustand from '../komponenten/Zustand.svelte';
  import { heute } from '../logik/format.js';
  import { meineEvents } from '../daten/speicher.svelte.js';

  const kommende = $derived(meineEvents().filter((e) => e.datum >= heute()));
  const vergangene = $derived(meineEvents().filter((e) => e.datum < heute()).reverse());
</script>

<div class="stapel weit">
  <h1>Deine Events</h1>
  {#if !kommende.length && !vergangene.length}
    <Zustand art="leer" symbol="kalender" titel="Hier ist noch nichts" text="Deine Events erscheinen hier, sobald du eines anlegst oder einer Einladung folgst." />
  {:else}
    <section class="stapel eng">
      <h2>Kommende</h2>
      {#if kommende.length}
        <ul class="raster">{#each kommende as event (event.id)}<li><EventKarte {event} /></li>{/each}</ul>
      {:else}<p>Gerade ist nichts geplant.</p>{/if}
    </section>
    {#if vergangene.length}
      <section class="stapel eng">
        <h2>Vergangene</h2>
        <ul class="raster">{#each vergangene as event (event.id)}<li><EventKarte {event} vergangen /></li>{/each}</ul>
      </section>
    {/if}
  {/if}
  <a class="knopf neu" href="#/neu"><Symbol name="plus" />Neues Event</a>
</div>

<style>
  .raster { display: grid; gap: 12px; }
  @media (min-width: 760px) { .raster { grid-template-columns: 1fr 1fr; } }
  .neu { position: sticky; bottom: calc(var(--leiste) + 12px); box-shadow: 0 6px 20px rgb(41 37 36 / 0.22); }
  @media (min-width: 700px) { .neu { bottom: 16px; justify-self: start; } }
</style>
