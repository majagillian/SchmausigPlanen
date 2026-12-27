<script>
  import Dialog from '../komponenten/Dialog.svelte';
  import FreigabeStand from '../komponenten/FreigabeStand.svelte';
  import LimitAnzeige from '../komponenten/LimitAnzeige.svelte';
  import PersonenBereich from '../komponenten/PersonenBereich.svelte';
  import PositionDialog from '../komponenten/PositionDialog.svelte';
  import PositionZeile from '../komponenten/PositionZeile.svelte';
  import Symbol from '../komponenten/Symbol.svelte';
  import Zahlenwaehler from '../komponenten/Zahlenwaehler.svelte';
  import Zustand from '../komponenten/Zustand.svelte';
  import ZuweisenDialog from '../komponenten/ZuweisenDialog.svelte';
  import { datumLang } from '../logik/format.js';
  import { kalenderLaden } from '../logik/kalender.js';
  import { teilen } from '../logik/teilen.js';
  import { brauchtFreigabe, essensartName, kategorienFuer } from '../logik/richtwerte.js';
  import { dabei, darfErgaenzen, eventHolen, eventLoeschen, freigabeStarten, freigeben, hatFreigegeben, istOrganisator, limit, meinePositionen, melden, mitgliedschaft, person, positionenVon, s } from '../daten/speicher.svelte.js';
  import { gehe } from '../router.svelte.js';

  let { teile } = $props();
  const event = $derived(eventHolen(teile[1]));
  const zugriff = $derived(event && mitgliedschaft(event.id)?.status === 'dabei');
  const orga = $derived(event && istOrganisator(event));
  const liste = $derived(event ? positionenVon(event.id) : []);
  const max = $derived(event ? limit(event) : 0);
  const meine = $derived(event ? meinePositionen(event.id).length : 0);

  let bereich = $state('liste');
  let filter = $state('alle');
  let positionDialog = $state(null); // null | { position }
  let zuweisenFuer = $state(null);
  let limitOffen = $state(false);
  let limitWert = $state(1);
  let loeschenOffen = $state(false);

  const filterListe = $derived([
    { id: 'alle', name: 'Alle', anzahl: liste.length },
    { id: 'offen', name: 'Offen', anzahl: liste.filter((p) => !p.verantwortlich).length },
    { id: 'meine', name: 'Meine', anzahl: meine },
  ]);
  const sichtbar = $derived(
    event?.status !== 'verteilung' || filter === 'alle' ? liste : filter === 'offen' ? liste.filter((p) => !p.verantwortlich) : liste.filter((p) => p.verantwortlich === s.ich)
  );
  const gruppen = $derived(
    event ? kategorienFuer(event.essensart).map((k) => ({ ...k, positionen: sichtbar.filter((p) => p.kategorie === k.id) })).filter((k) => k.positionen.length) : []
  );
  const phasen = [{ id: 'entwurf', name: 'Entwurf' }, { id: 'freigabe', name: 'Freigabe' }, { id: 'verteilung', name: 'Verteilung' }];
  const phase = $derived(phasen.findIndex((p) => p.id === event?.status));
</script>

{#if !zugriff}
  <h1 class="nur-vorlesen">Event nicht gefunden</h1>
  <Zustand art="fehler" titel="Dieses Event ist nicht verfügbar" text="Es wurde gelöscht, oder du bist noch nicht dabei. Frag die Person, die es organisiert, nach einem Einladungslink.">
    <a class="knopf" href="#/events">Zu deinen Events</a>
  </Zustand>
{:else}
  <div class="stapel weit">
    <div class="stapel">
      <a class="zurueck" href="#/events"><Symbol name="zurueck" />Events</a>
      <div class="titel">
        <span class="bild"><Symbol name={event.essensart} groesse={40} /></span>
        <div>
          <h1>{event.titel}</h1>
          <p class="leise">{essensartName(event.essensart)} für {event.gaeste} Gäste, {orga ? 'von dir' : `von ${person(event.organisator).name}`} organisiert</p>
        </div>
      </div>
      <ul class="eckdaten">
        <li><Symbol name="kalender" />{datumLang(event.datum)}, {event.uhrzeit} Uhr</li>
        <li><Symbol name="ort" />{event.ort}</li>
      </ul>
      {#if brauchtFreigabe(event.essensart)}
        <ol class="phasen" aria-label="Stand der Planung">
          {#each phasen as p, i}
            <li class={{ fertig: i < phase }} aria-current={i === phase ? 'step' : undefined}>{#if i < phase}<Symbol name="haken" groesse={18} />{/if}{p.name}{#if i < phase}<span class="nur-vorlesen"> abgeschlossen</span>{/if}</li>
          {/each}
        </ol>
      {/if}
      <div class="umschalter" role="group" aria-label="Bereich wählen">
        {#each [['liste', 'Liste'], ['personen', 'Personen'], ['mehr', 'Mehr']] as [id, name]}
          <button aria-pressed={bereich === id} onclick={() => (bereich = id)}>{name}</button>
        {/each}
      </div>
    </div>

    {#if bereich === 'personen'}
      <PersonenBereich {event} />
    {:else if bereich === 'mehr'}
      <section class="stapel eng mehr">
        <h2>Mehr</h2>
        <button class="knopf zweit" onclick={() => teilen(`${event.titel} am ${datumLang(event.datum)}, ${event.uhrzeit} Uhr. Hier geht es zur Liste:`, event)}><Symbol name="teilen" />Event teilen</button>
        <button class="knopf zweit" onclick={() => { kalenderLaden(event); melden('Kalenderdatei erstellt. Öffne sie, um den Termin zu speichern. (In der Vorschau kann der Download gesperrt sein.)'); }}><Symbol name="kalender" />In den Kalender</button>
        <a class="knopf zweit" href="#/neu/{event.id}"><Symbol name="kopie" />Event kopieren</a>
        {#if orga}
          <a class="knopf zweit" href="#/event/{event.id}/bearbeiten"><Symbol name="stift" />Event bearbeiten</a>
          <button class="knopf zweit" onclick={() => { limitWert = max || 1; limitOffen = true; }}><Symbol name="korb" />Limit pro Person: {max}{event.limitManuell ? ' (von dir festgelegt)' : ''}</button>
          <button class="knopf schlicht" onclick={() => (loeschenOffen = true)}><Symbol name="muell" />Event löschen</button>
        {/if}
      </section>
    {:else}
      {#if event.status === 'freigabe'}<FreigabeStand {event} />{/if}
      {#if event.status === 'entwurf'}
        <p class="hinweis"><Symbol name="info" /><span>{orga ? 'Passe die Liste an und lade deine Freunde ein. Starte dann die Freigabe.' : `${person(event.organisator).name} stellt die Liste gerade zusammen. Danach kannst du sie prüfen und freigeben.`}</span></p>
      {/if}

      <section class="stapel">
        <div class="reihe zwischen">
          <h2>Besorgungen</h2>
          {#if darfErgaenzen(event)}<button class="knopf zweit klein" onclick={() => (positionDialog = {})}><Symbol name="plus" groesse={20} />Ergänzen</button>{/if}
        </div>
        {#if event.status === 'verteilung' && liste.length}
          <div class="umschalter" role="group" aria-label="Liste filtern">
            {#each filterListe as f}<button aria-pressed={filter === f.id} onclick={() => (filter = f.id)}>{f.name} ({f.anzahl})</button>{/each}
          </div>
        {/if}
        {#if !liste.length}
          <Zustand art="leer" titel="Die Liste ist noch leer" text={darfErgaenzen(event) ? 'Ergänze die erste Position, zum Beispiel Brot oder Getränke.' : 'Hier erscheinen die Besorgungen, sobald sie feststehen.'} />
        {:else if !gruppen.length}
          <Zustand art="leer" symbol="haken" titel={filter === 'offen' ? 'Alles ist vergeben' : 'Du hast noch nichts übernommen'} text={filter === 'offen' ? 'Jede Position hat eine verantwortliche Person.' : 'Schau unter „Offen“ und übernimm, was dir passt.'} />
        {:else}
          <p class="allergie"><Symbol name="warnung" /><span>Allergene bitte immer selbst auf der Packung prüfen. Die Angaben hier sind nur Anhaltspunkte.</span></p>
          {#each gruppen as g (g.id)}
            <section class="stapel eng">
              <h3>{g.name}</h3>
              <ul class="karte block">
                {#each g.positionen as p (p.id)}
                  <PositionZeile {event} position={p} bearbeiten={(position) => (positionDialog = { position })} zuweisen={(position) => (zuweisenFuer = position)} />
                {/each}
              </ul>
            </section>
          {/each}
        {/if}
      </section>

      {#if event.status === 'entwurf' && orga}
        <div class="aktionsleiste">
          <p>{dabei(event.id).length < event.unterstuetzer ? `Erst ${dabei(event.id).length} von ${event.unterstuetzer} dabei. Am besten wartest du, bis alle beigetreten sind.` : 'Alle sind dabei. Ihr könnt loslegen.'}</p>
          <button class="knopf" onclick={() => freigabeStarten(event) && scrollTo(0, 0)}>Freigabe starten</button>
        </div>
      {:else if event.status === 'freigabe' && !hatFreigegeben(event.id)}
        <div class="aktionsleiste">
          <p>Passt die Liste für dich? Du kannst vorher noch etwas ergänzen.</p>
          <button class="knopf" onclick={() => { freigeben(event); scrollTo(0, 0); }}><Symbol name="haken" />Liste freigeben</button>
        </div>
      {:else if event.status === 'verteilung' && liste.length}
        <div class="aktionsleiste"><LimitAnzeige anzahl={meine} {max} /></div>
      {/if}
    {/if}
  </div>

  {#if positionDialog}<PositionDialog {event} position={positionDialog.position} schliessen={() => (positionDialog = null)} />{/if}
  {#if zuweisenFuer}<ZuweisenDialog {event} position={zuweisenFuer} schliessen={() => (zuweisenFuer = null)} />{/if}
  {#if limitOffen}
    <Dialog titel="Limit pro Person" schliessen={() => (limitOffen = false)}>
      <div class="stapel">
        <p>So viele Positionen darf jede Person höchstens übernehmen. Schon übernommene bleiben bestehen.</p>
        <Zahlenwaehler name="Höchstens" bind:wert={limitWert} min={1} max={50} />
        <button class="knopf breit" onclick={() => { event.limitManuell = limitWert; limitOffen = false; melden(`Das Limit ist jetzt ${limitWert}.`); }}>Speichern</button>
        <button class="knopf schlicht breit" onclick={() => { event.limitManuell = null; limitOffen = false; melden('Das Limit wird wieder automatisch berechnet.'); }}>Automatisch berechnen</button>
      </div>
    </Dialog>
  {/if}
  {#if loeschenOffen}
    <Dialog titel="Event löschen?" schliessen={() => (loeschenOffen = false)}>
      <div class="stapel">
        <p>„{event.titel}“ wird für alle gelöscht, mit der ganzen Liste. Das lässt sich nicht rückgängig machen.</p>
        <button class="knopf breit" onclick={() => { const id = event.id; loeschenOffen = false; gehe('events'); eventLoeschen(id); melden('Event gelöscht.'); }}>Endgültig löschen</button>
        <button class="knopf zweit breit" onclick={() => (loeschenOffen = false)}>Behalten</button>
      </div>
    </Dialog>
  {/if}
{/if}

<style>
  .zurueck { display: inline-flex; align-items: center; gap: 4px; justify-self: start; min-height: 44px; padding-right: 12px; font-weight: 600; text-decoration: none; }
  .titel { display: flex; gap: 16px; align-items: center; }
  .bild { flex: none; display: grid; place-items: center; width: 72px; height: 72px; border-radius: 24px; background: var(--primaer); color: #fff; }
  .eckdaten { display: grid; gap: 6px; }
  .eckdaten li { display: flex; gap: 10px; }
  .eckdaten :global(svg) { color: var(--primaer); }
  .phasen { list-style: none; display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 0; padding: 0; }
  .phasen li { display: flex; align-items: center; justify-content: center; gap: 4px; padding: 7px 4px; border-bottom: 5px solid var(--linie); font-size: 0.9375rem; }
  .phasen .fertig { border-color: var(--akzent); }
  .phasen [aria-current] { border-color: var(--primaer); font-weight: 600; color: var(--primaer); }
  .umschalter { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 4px; padding: 4px; border-radius: 16px; background: var(--linie); }
  .umschalter button { min-height: 44px; padding: 6px; border: 0; border-radius: 12px; background: none; font-weight: 600; }
  .umschalter [aria-pressed='true'] { background: #fff; color: var(--primaer); box-shadow: 0 1px 4px rgb(41 37 36 / 0.18); }
  .block { padding: 0; overflow: hidden; }
  .allergie { display: flex; gap: 10px; }
  .allergie :global(svg) { color: var(--primaer); margin-top: 1px; }
  .mehr { max-width: 460px; }
  .mehr .knopf { justify-content: flex-start; text-align: left; }
  @media (min-width: 700px) { .aktionsleiste { grid-template-columns: 1fr auto; align-items: center; } }
</style>
