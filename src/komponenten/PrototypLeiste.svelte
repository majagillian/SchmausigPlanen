<script>
  // NUR PROTOTYP: Person und Anzeigezustand umschalten. Entfällt in Phase 4.
  import { s, zuruecksetzen } from '../daten/speicher.svelte.js';
</script>

<aside aria-label="Prototyp-Steuerung">
  <strong>Prototyp<span class="lang"> mit Beispieldaten</span></strong>
  {#if s.ich}
    <label><span class="lang">Ansicht als</span>
      <select bind:value={s.ich} aria-label="Ansicht als">
        {#each s.personen as p}<option value={p.id}>{p.name}</option>{/each}
      </select>
    </label>
    <label><span class="lang">Zustand</span>
      <select bind:value={s.demo} aria-label="Zustand">
        <option value="normal">Normal</option>
        <option value="laden">Lädt</option>
        <option value="leer">Leer</option>
        <option value="fehler">Fehler</option>
      </select>
    </label>
  {/if}
  <button onclick={zuruecksetzen}>Zurücksetzen</button>
</aside>

<style>
  aside { display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; justify-content: center; padding: 6px 16px; background: var(--text); color: #fff; font-size: 0.875rem; }
  label { display: flex; align-items: center; gap: 6px; }
  select, button { min-height: 44px; padding: 4px 10px; border: 1px solid #a8a29e; border-radius: 8px; background: #44403c; color: #fff; }
  :focus-visible { outline-color: #fff; }
  @media (max-width: 480px) { .lang { display: none; } aside { gap: 6px 8px; padding: 6px 8px; } select, button { padding: 4px 6px; } }
</style>
