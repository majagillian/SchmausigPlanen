<script>
  // Position ergänzen oder ändern
  import Dialog from './Dialog.svelte';
  import Eingabefeld from './Eingabefeld.svelte';
  import Chips from './Chips.svelte';
  import { ALLERGIEN, kategorienFuer } from '../logik/richtwerte.js';
  import { darfLoeschen, positionLoeschen, positionSpeichern } from '../daten/speicher.svelte.js';

  let { event, position = null, schliessen } = $props();
  // Große Grammzahlen als Kilogramm anbieten
  const inKg = position?.einheit === 'g' && position.menge >= 1000;
  let name = $state(position?.name ?? '');
  let kategorie = $state(position?.kategorie ?? 'zutaten');
  let menge = $state(position ? String(inKg ? position.menge / 1000 : position.menge).replace('.', ',') : '');
  let einheit = $state(inKg ? 'kg' : (position?.einheit ?? 'Stück'));
  let kennzeichen = $state(position?.kennzeichen ?? '');
  let allergene = $state([...(position?.allergene ?? [])]);
  let fehler = $state({});

  async function speichern(e) {
    e.preventDefault();
    const zahl = Number(menge.trim().replace(',', '.'));
    fehler = {
      name: name.trim() ? '' : 'Der Name fehlt. Trage ein, was besorgt werden soll.',
      menge: zahl > 0 ? '' : 'Die Menge passt nicht. Trage eine Zahl größer als 0 ein.',
    };
    if (fehler.name || fehler.menge) return;
    const ok = await positionSpeichern(event, {
      ...(position && { id: position.id }),
      name: name.trim(), kategorie, menge: einheit === 'kg' ? zahl * 1000 : zahl, einheit: einheit === 'kg' ? 'g' : einheit,
      kennzeichen, allergene: [...allergene],
    });
    if (ok) schliessen();
  }
</script>

<Dialog titel={position ? 'Position ändern' : 'Position ergänzen'} {schliessen}>
  <form class="stapel" onsubmit={speichern} novalidate>
    <Eingabefeld name="Was wird gebraucht?" bind:wert={name} fehler={fehler.name} autocomplete="off" />
    <div class="zwei">
      <Eingabefeld name="Menge" bind:wert={menge} fehler={fehler.menge} inputmode="decimal" autocomplete="off" />
      <div class="feld">
        <label for="einheit">Einheit</label>
        <select id="einheit" bind:value={einheit}>
          {#each ['g', 'kg', 'l', 'Stück', 'Packungen'] as e}<option>{e}</option>{/each}
        </select>
      </div>
    </div>
    <div class="feld">
      <label for="kategorie">Kategorie</label>
      <select id="kategorie" bind:value={kategorie}>
        {#each kategorienFuer(event.essensart) as k}<option value={k.id}>{k.name}</option>{/each}
      </select>
    </div>
    <div class="feld">
      <label for="kennzeichen">Ernährung</label>
      <select id="kennzeichen" bind:value={kennzeichen}>
        <option value="">Keine Angabe</option>
        <option value="vegan">Vegan</option>
        <option value="vegetarisch">Vegetarisch</option>
        <option value="fisch">Mit Fisch</option>
        <option value="fleisch">Mit Fleisch</option>
      </select>
    </div>
    <details>
      <summary>Allergene angeben{allergene.length ? ` (${allergene.length})` : ''}</summary>
      <Chips titel="Was ist enthalten?" optionen={ALLERGIEN.map((a) => ({ id: a, name: a }))} bind:wert={allergene} />
    </details>
    <button class="knopf breit">Speichern</button>
    {#if position && darfLoeschen(event, position)}
      <button type="button" class="knopf schlicht breit" onclick={async () => (await positionLoeschen(position)) && schliessen()}>Position löschen</button>
    {/if}
  </form>
</Dialog>

<style>
  .zwei { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: start; }
  summary { min-height: 44px; padding: 9px 0; font-weight: 600; color: var(--primaer); cursor: pointer; }
</style>
