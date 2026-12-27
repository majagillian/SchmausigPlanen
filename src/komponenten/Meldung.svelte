<script>
  // Kurze Rückmeldung nach einer Aktion. Fehler bleiben stehen, bis man sie schließt.
  import Symbol from './Symbol.svelte';
  import { s } from '../daten/speicher.svelte.js';

  $effect(() => {
    if (s.meldung?.art !== 'ok') return;
    const uhr = setTimeout(() => (s.meldung = null), 6000);
    return () => clearTimeout(uhr);
  });
</script>

<div class="bereich" role="status" aria-live="polite">
  {#if s.meldung}
    <div class="meldung">
      <Symbol name={s.meldung.art === 'fehler' ? 'warnung' : 'haken'} />
      <p>{s.meldung.text}</p>
      <button aria-label="Meldung schließen" onclick={() => (s.meldung = null)}><Symbol name="zu" /></button>
    </div>
  {/if}
</div>

<style>
  .bereich { position: fixed; z-index: 30; inset: 12px 12px auto; display: grid; justify-items: center; pointer-events: none; }
  .meldung { pointer-events: auto; display: flex; align-items: center; gap: 12px; max-width: 520px; padding: 8px 8px 8px 16px; border: 1px solid #a8a29e; border-radius: 16px; background: var(--text); color: #fff; box-shadow: 0 10px 30px rgb(41 37 36 / 0.3); }
  p { flex: 1; }
  button { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 12px; background: none; color: #fff; }
  button:focus-visible { outline-color: #fff; }
</style>
