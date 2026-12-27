<script>
  // Zahl per Plus und Minus oder direkt eingeben
  import Symbol from './Symbol.svelte';
  let { name, wert = $bindable(0), min = 0, max = 200, hilfe = '' } = $props();
  const id = $props.id();
  const setzen = (n) => (wert = Math.min(max, Math.max(min, Math.round(Number(n) || 0))));
</script>

<div class="zeile">
  <div>
    <label for={id}>{name}</label>
    {#if hilfe}<p class="leise" id="{id}-hilfe">{hilfe}</p>{/if}
  </div>
  <div class="waehler">
    <button type="button" aria-label="{name}: eins weniger" disabled={wert <= min} onclick={() => setzen(wert - 1)}><Symbol name="minus" /></button>
    <input {id} type="text" inputmode="numeric" value={wert} onchange={(e) => { setzen(e.target.value); e.target.value = wert; }} aria-describedby={hilfe ? `${id}-hilfe` : undefined} />
    <button type="button" aria-label="{name}: eins mehr" disabled={wert >= max} onclick={() => setzen(wert + 1)}><Symbol name="plus" /></button>
  </div>
</div>

<style>
  .zeile { display: flex; justify-content: space-between; align-items: center; gap: 14px; }
  label { font-weight: 600; }
  .waehler { display: flex; flex: none; border: 1px solid var(--linie-feld); border-radius: 14px; background: #fff; }
  button { display: grid; place-items: center; width: 46px; height: 48px; border: 0; border-radius: 13px; background: none; color: var(--primaer); }
  button:hover:enabled { background: var(--primaer-hell); }
  button:disabled { color: #a8a29e; cursor: default; }
  input { width: 48px; border: 0; background: none; text-align: center; font-weight: 600; font-size: 1.1rem; border-radius: 6px; }
</style>
