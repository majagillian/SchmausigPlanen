<script>
  import Symbol from './Symbol.svelte';
  import { datumTeile } from '../logik/format.js';
  import { essensartName } from '../logik/richtwerte.js';
  import { hatFreigegeben, istOrganisator, meinePositionen, positionenVon } from '../daten/speicher.svelte.js';

  let { event, vergangen = false } = $props();
  const d = $derived(datumTeile(event.datum));
  const offen = $derived(positionenVon(event.id).filter((p) => !p.verantwortlich).length);
  const meine = $derived(meinePositionen(event.id).length);
  // Eine Zeile, die den Stand in Worten zeigt
  const stand = $derived(
    vergangen ? { symbol: 'haken', text: 'Vorbei' }
    : event.status === 'entwurf' ? { symbol: 'stift', text: 'Liste ist noch im Entwurf' }
    : event.status === 'freigabe' ? (hatFreigegeben(event.id) ? { symbol: 'uhr', text: 'Wartet auf Freigabe der anderen' } : { symbol: 'warnung', text: 'Deine Freigabe fehlt' })
    : offen ? { symbol: 'offen', text: `${offen} offen, ${meine} bei dir` }
    : { symbol: 'haken', text: `Alles vergeben, ${meine} bei dir` }
  );
</script>

<a class={["eventkarte", { vergangen }]} href="#/event/{event.id}">
  <span class="datum"><span>{d.wochentag}</span><strong>{d.tag}</strong><span>{d.monat}</span></span>
  <span class="text">
    <strong>{event.titel}</strong>
    <span class="leise">{essensartName(event.essensart)}, {event.uhrzeit} Uhr{istOrganisator(event) ? ', von dir' : ''}</span>
    <span class="stand"><Symbol name={stand.symbol} groesse={18} />{stand.text}</span>
  </span>
  <Symbol name="weiter" />
</a>

<style>
  .eventkarte { display: flex; align-items: center; gap: 16px; padding: 12px 14px 12px 12px; background: #fff; border: 1px solid var(--linie); border-radius: 18px; color: var(--text); text-decoration: none; }
  .eventkarte:hover { border-color: var(--primaer); }
  .datum { flex: none; display: grid; justify-items: center; width: 68px; padding: 10px 0; border-radius: 12px; background: var(--primaer); color: #fff; font-size: 0.875rem; line-height: 1.25; }
  .datum strong { font: 600 1.6rem/1.1 'Fredoka', sans-serif; }
  .vergangen .datum { background: var(--sekundaer); }
  .text { flex: 1; display: grid; gap: 2px; }
  .text > strong { font: 500 1.15rem/1.25 'Fredoka', sans-serif; }
  .stand { display: flex; align-items: center; gap: 6px; font-weight: 600; }
</style>
