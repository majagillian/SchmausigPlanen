<script>
  // Event anlegen, bearbeiten oder kopieren – in drei kurzen Schritten
  import { tick } from 'svelte';
  import Chips from '../komponenten/Chips.svelte';
  import Eingabefeld from '../komponenten/Eingabefeld.svelte';
  import Symbol from '../komponenten/Symbol.svelte';
  import Zahlenwaehler from '../komponenten/Zahlenwaehler.svelte';
  import Zustand from '../komponenten/Zustand.svelte';
  import { ALLERGIEN, ESSENSARTEN, brauchtFreigabe, kategorienFuer } from '../logik/richtwerte.js';
  import { heute } from '../logik/format.js';
  import { eventHolen, eventSpeichern, istOrganisator, melden, mitgliedschaft } from '../daten/speicher.svelte.js';
  import { gehe } from '../router.svelte.js';

  let { teile } = $props();
  const bearbeiten = teile[0] === 'bearbeiten';
  const vorlage = teile[1] ? eventHolen(teile[1]) : null;
  const erlaubt = !teile[1] || (vorlage && (bearbeiten ? istOrganisator(vorlage) : mitgliedschaft(vorlage.id)));

  const start = vorlage ? $state.snapshot(vorlage) : null;
  const entwurf = $state({
    titel: start?.titel ?? '', datum: bearbeiten ? start?.datum : '', uhrzeit: start?.uhrzeit ?? '19:00', ort: start?.ort ?? '',
    essensart: start?.essensart ?? 'raclette', gaeste: start?.gaeste ?? 8, unterstuetzer: start?.unterstuetzer ?? 4,
    ernaehrung: start?.ernaehrung ?? { vegetarisch: 0, vegan: 0, pesketarisch: 0 }, allergien: start?.allergien ?? [],
    kategorien: start?.kategorien ?? kategorienFuer('raclette').map((k) => k.id),
  });
  let schritt = $state(1);
  let fehler = $state({});
  const namen = ['Eckdaten', 'Gäste', 'Kategorien'];
  let allergieNamen = $state(entwurf.allergien.map((a) => a.name));
  let ueberschrift = $state();

  // Ausgewählte Allergien bekommen je eine Personenzahl
  $effect(() => {
    const neu = allergieNamen.map((name) => entwurf.allergien.find((a) => a.name === name) ?? { name, anzahl: 1 });
    if (neu.length !== entwurf.allergien.length) entwurf.allergien = neu;
  });
  // Hauptgericht passt nur zu Büffet und Grillen
  let vorigeArt = entwurf.essensart;
  $effect(() => {
    if (entwurf.essensart === vorigeArt) return;
    vorigeArt = entwurf.essensart;
    entwurf.kategorien = entwurf.kategorien.filter((k) => k !== 'hauptgericht');
    if (entwurf.essensart !== 'raclette') entwurf.kategorien.push('hauptgericht');
  });

  function pruefen() {
    fehler = {};
    if (schritt === 1) {
      if (!entwurf.titel.trim()) fehler.titel = 'Der Titel fehlt. Zum Beispiel: Raclette bei Lena.';
      if (!entwurf.datum) fehler.datum = 'Das Datum fehlt. Wähle einen Tag aus.';
      else if (!bearbeiten && entwurf.datum < heute()) fehler.datum = 'Das Datum liegt in der Vergangenheit. Wähle einen späteren Tag.';
      if (!entwurf.uhrzeit) fehler.uhrzeit = 'Die Uhrzeit fehlt. Wähle, wann es losgeht.';
      if (!entwurf.ort.trim()) fehler.ort = 'Der Ort fehlt. Trage ein, wo ihr euch trefft.';
    }
    if (schritt === 2) {
      const { vegetarisch, vegan, pesketarisch } = entwurf.ernaehrung;
      if (vegetarisch + vegan + pesketarisch > entwurf.gaeste) fehler.gaeste = `Du hast mehr Personen mit besonderer Ernährung angegeben als Gäste (${entwurf.gaeste}). Passe eine der Zahlen an.`;
      else if (entwurf.unterstuetzer > entwurf.gaeste) fehler.gaeste = 'Es helfen mehr Personen als Gäste kommen. Passe eine der beiden Zahlen an.';
      else if (entwurf.allergien.some((a) => a.anzahl > entwurf.gaeste)) fehler.gaeste = 'Bei einer Allergie stehen mehr Personen als Gäste. Passe die Zahl an.';
    }
    if (schritt === 3 && !entwurf.kategorien.length) fehler.kategorien = 'Wähle mindestens eine Kategorie aus.';
    return !Object.keys(fehler).length;
  }

  async function wechseln(n) {
    schritt = n;
    await tick();
    ueberschrift.focus({ preventScroll: true });
    scrollTo(0, 0);
  }

  async function absenden(e) {
    e.preventDefault();
    if (!pruefen()) {
      await tick();
      document.querySelector('form [aria-invalid=true], form [role=alert]')?.focus();
      return;
    }
    if (schritt < 3) return wechseln(schritt + 1);
    const daten = $state.snapshot(entwurf);
    const id = await eventSpeichern({ ...(bearbeiten && { id: vorlage.id }), ...daten, titel: daten.titel.trim(), ort: daten.ort.trim() });
    if (!id) return;
    melden(bearbeiten ? 'Event gespeichert. Die Mengen sind neu berechnet.' : 'Event angelegt. Prüfe die Liste und lade deine Freunde ein.');
    gehe(`event/${id}`);
  }
</script>

{#if !erlaubt}
  <h1 class="nur-vorlesen">Kein Zugriff</h1>
  <Zustand art="fehler" titel="Das geht hier nicht" text="Nur die organisierende Person kann dieses Event bearbeiten."><a class="knopf" href="#/events">Zu deinen Events</a></Zustand>
{:else}
  <form class="stapel weit" onsubmit={absenden} novalidate>
    <div class="stapel eng">
      <h1>{bearbeiten ? 'Event bearbeiten' : vorlage ? 'Event kopieren' : 'Neues Event'}</h1>
      <h2 class="schritt" tabindex="-1" bind:this={ueberschrift}>Schritt {schritt} von 3: {namen[schritt - 1]}</h2>
      <div class="balken" aria-hidden="true">{#each namen as _, i}<span class={{ voll: i < schritt }}></span>{/each}</div>
    </div>

    {#if schritt === 1}
      <Chips titel="Was gibt es zu essen?" optionen={ESSENSARTEN} bind:wert={entwurf.essensart} einzeln mitSymbol />
      <p class="hinweis"><Symbol name="info" /><span>{brauchtFreigabe(entwurf.essensart) ? 'Hier geben erst alle die Liste frei. Danach werden die Besorgungen verteilt.' : 'Beim Büffet können alle sofort Besorgungen übernehmen.'}</span></p>
      <Eingabefeld name="Titel" bind:wert={entwurf.titel} fehler={fehler.titel} autocomplete="off" />
      <div class="zwei">
        <Eingabefeld name="Datum" typ="date" bind:wert={entwurf.datum} fehler={fehler.datum} />
        <Eingabefeld name="Uhrzeit" typ="time" bind:wert={entwurf.uhrzeit} fehler={fehler.uhrzeit} />
      </div>
      <Eingabefeld name="Ort" bind:wert={entwurf.ort} fehler={fehler.ort} autocomplete="off" />
    {:else if schritt === 2}
      {#if fehler.gaeste}<p class="hinweis" role="alert" tabindex="-1"><Symbol name="warnung" /><span>{fehler.gaeste}</span></p>{/if}
      <div class="karte stapel">
        <Zahlenwaehler name="Gäste" hilfe="Alle, die mitessen, auch du" bind:wert={entwurf.gaeste} min={1} />
        <Zahlenwaehler name="Unterstützer:innen" hilfe="Alle, die etwas besorgen, auch du" bind:wert={entwurf.unterstuetzer} min={1} />
      </div>
      <section class="stapel eng">
        <h3>Wie viele davon essen …</h3>
        <div class="karte stapel">
          <Zahlenwaehler name="Vegetarisch" bind:wert={entwurf.ernaehrung.vegetarisch} max={entwurf.gaeste} />
          <Zahlenwaehler name="Vegan" bind:wert={entwurf.ernaehrung.vegan} max={entwurf.gaeste} />
          <Zahlenwaehler name="Pesketarisch" hilfe="Fisch ja, Fleisch nein" bind:wert={entwurf.ernaehrung.pesketarisch} max={entwurf.gaeste} />
        </div>
      </section>
      <Chips titel="Gibt es Allergien oder Unverträglichkeiten?" optionen={ALLERGIEN.map((a) => ({ id: a, name: a }))} bind:wert={allergieNamen} />
      {#if entwurf.allergien.length}
        <div class="karte stapel">
          {#each entwurf.allergien as a (a.name)}<Zahlenwaehler name="{a.name}: Personen" bind:wert={a.anzahl} min={1} max={entwurf.gaeste} />{/each}
        </div>
      {/if}
    {:else}
      <Chips titel="Was soll auf die Liste?" optionen={kategorienFuer(entwurf.essensart)} bind:wert={entwurf.kategorien} />
      {#if fehler.kategorien}<p class="hinweis" role="alert" tabindex="-1"><Symbol name="warnung" /><span>{fehler.kategorien}</span></p>{/if}
      <p>Die App schlägt dir gleich passende Positionen und Mengen vor. Du kannst alles ändern.</p>
    {/if}

    <div class="knoepfe">
      {#if schritt > 1}<button type="button" class="knopf zweit" onclick={() => wechseln(schritt - 1)}>Zurück</button>{:else}<a class="knopf zweit" href={bearbeiten ? `#/event/${vorlage.id}` : '#/events'}>Abbrechen</a>{/if}
      <button class="knopf">{schritt < 3 ? 'Weiter' : bearbeiten ? 'Speichern' : 'Liste erstellen'}</button>
    </div>
  </form>
{/if}

<style>
  form { max-width: 620px; margin: 0 auto; }
  .schritt { font-size: 1.05rem; font-weight: 500; }
  .schritt:focus { outline: none; }
  .balken { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
  .balken span { height: 8px; border-radius: 4px; background: var(--linie); }
  .balken .voll { background: var(--akzent); }
  .zwei { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)); gap: 16px; align-items: start; }
  .knoepfe { display: grid; grid-template-columns: 1fr 1.6fr; gap: 12px; }
</style>
