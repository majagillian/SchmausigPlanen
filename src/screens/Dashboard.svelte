<script>
  import EventKarte from '../komponenten/EventKarte.svelte';
  import Symbol from '../komponenten/Symbol.svelte';
  import Zustand from '../komponenten/Zustand.svelte';
  import { datumLang, heute, mengeText, plural } from '../logik/format.js';
  import { hatFreigegeben, ich, meineEvents, meinePositionen, person, positionenVon, wurdeErinnert } from '../daten/speicher.svelte.js';

  const kommende = $derived(meineEvents().filter((e) => e.datum >= heute()));
  const einladungen = $derived(meineEvents('eingeladen').filter((e) => e.datum >= heute()));
  const freigabeFehlt = $derived(kommende.filter((e) => e.status === 'freigabe' && !hatFreigegeben(e.id)));
  const besorgungen = $derived(kommende.flatMap((e) => meinePositionen(e.id).map((p) => ({ ...p, original: p, event: e }))));
  const offene = $derived(
    kommende.filter((e) => e.status === 'verteilung').map((event) => ({ event, anzahl: positionenVon(event.id).filter((p) => !p.verantwortlich).length })).filter((x) => x.anzahl)
  );
</script>

<div class="stapel weit">
  <h1>Hallo {ich().name}!</h1>

  {#if einladungen.length || freigabeFehlt.length}
    <section class="stapel eng" aria-label="Wartet auf dich">
      {#each freigabeFehlt as e (e.id)}
        <div class="hinweis">
          <Symbol name={wurdeErinnert(e.id) ? 'glocke' : 'info'} />
          <div class="inhalt">
            <p><strong>{wurdeErinnert(e.id) ? `${person(e.organisator).name} erinnert dich: ` : ''}Deine Freigabe fehlt noch.</strong><br />Prüfe die Liste für „{e.titel}“.</p>
            <a class="knopf klein" href="#/event/{e.id}">Liste prüfen</a>
          </div>
        </div>
      {/each}
      {#each einladungen as e (e.id)}
        <div class="hinweis">
          <Symbol name="kalender" />
          <div class="inhalt">
            <p><strong>{person(e.organisator).name} lädt dich ein: {e.titel}</strong><br />{datumLang(e.datum)}</p>
            <a class="knopf klein" href="#/beitreten/{e.einladung}">Einladung ansehen</a>
          </div>
        </div>
      {/each}
    </section>
  {/if}

  {#if kommende.length}
    <div class="spalten">
      <section class="stapel eng">
        <h2>Nächstes Event</h2>
        <EventKarte event={kommende[0]} />
        {#if offene.length}
          <h2 class="abstand">Hier fehlt noch etwas</h2>
          <ul class="karte liste">
            {#each offene as o (o.event.id)}
              <li><a href="#/event/{o.event.id}"><span><strong>{plural(o.anzahl, 'Position', 'Positionen')} offen</strong><br />{o.event.titel}</span><Symbol name="weiter" /></a></li>
            {/each}
          </ul>
        {/if}
      </section>
      <section class="stapel eng">
        <h2>Das besorgst du</h2>
        {#if besorgungen.length}
          <ul class="karte liste">
            {#each besorgungen as p (p.id)}
              <li>
                <label>
                  <input type="checkbox" checked={p.besorgt} onchange={(e) => (p.original.besorgt = e.target.checked)} />
                  <span><strong class={{ fertig: p.besorgt }}>{p.name}, {mengeText(p.menge, p.einheit)}</strong><br />{p.besorgt ? 'Besorgt' : p.event.titel}</span>
                </label>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="karte">Noch nichts. Sobald du etwas übernimmst, steht es hier.</p>
        {/if}
      </section>
    </div>
    <a class="knopf zweit" href="#/neu"><Symbol name="plus" />Neues Event</a>
  {:else}
    <Zustand art="leer" symbol="kalender" titel="Noch kein Event geplant" text="Lege ein Event an und lade deine Freunde ein. Die App schlägt dir passende Mengen vor.">
      <a class="knopf" href="#/neu"><Symbol name="plus" />Neues Event</a>
    </Zustand>
  {/if}
</div>

<style>
  .spalten { display: grid; gap: 28px; align-items: start; }
  @media (min-width: 760px) { .spalten { grid-template-columns: 1fr 1fr; } }
  .abstand { margin-top: 20px; }
  .liste { padding: 4px 16px; line-height: 1.45; }
  .liste li + li { border-top: 1px solid var(--linie); }
  .liste a, .liste label { display: flex; align-items: center; gap: 14px; min-height: 64px; padding: 10px 0; color: var(--text); text-decoration: none; cursor: pointer; }
  .liste a { justify-content: space-between; }
  .liste a:hover strong { text-decoration: underline; }
  input { flex: none; width: 26px; height: 26px; accent-color: var(--primaer); }
  .fertig { text-decoration: line-through; }
</style>
