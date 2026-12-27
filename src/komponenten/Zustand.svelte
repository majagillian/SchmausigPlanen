<script>
  // Einheitliche Anzeige für Laden, Leer und Fehler
  import Symbol from './Symbol.svelte';
  let { art, titel = '', text = '', symbol = 'korb', children } = $props();
</script>

{#if art === 'laden'}
  <div class="stapel" role="status">
    <span class="nur-vorlesen">Wird geladen …</span>
    <div class="balken kurz"></div>
    <div class="balken hoch"></div>
    <div class="balken"></div>
    <div class="balken"></div>
  </div>
{:else}
  <div class="zustand" role={art === 'fehler' ? 'alert' : undefined}>
    <span class="kreis"><Symbol name={art === 'fehler' ? 'warnung' : symbol} groesse={34} /></span>
    <h2>{titel}</h2>
    <p>{text}</p>
    {@render children?.()}
  </div>
{/if}

<style>
  .balken { height: 72px; border-radius: 18px; background: var(--linie); animation: puls 1.3s ease-in-out infinite alternate; }
  .balken.kurz { height: 38px; width: 55%; }
  .balken.hoch { height: 170px; }
  @keyframes puls { to { opacity: 0.45; } }
  .zustand { display: grid; justify-items: center; gap: 12px; padding: 36px 16px; text-align: center; }
  .zustand p { max-width: 42ch; }
  .kreis { display: grid; place-items: center; width: 76px; height: 76px; border-radius: 26px; background: var(--primaer-hell); color: var(--primaer); }
</style>
