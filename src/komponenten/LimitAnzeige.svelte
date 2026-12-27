<script>
  // „2 von 3 ausgewählt“ als Text und als Punkte
  let { anzahl, max } = $props();
</script>

<div class="limit">
  <div class="punkte" aria-hidden="true">
    {#each { length: Math.min(max, 10) } as _, i}<span class={{ voll: i < anzahl }}></span>{/each}
  </div>
  <p><strong>{anzahl} von {max} ausgewählt</strong>{anzahl >= max ? ' – dein Limit ist erreicht' : ''}</p>
</div>

<style>
  .limit { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; }
  .punkte { display: flex; gap: 6px; }
  .punkte span { width: 22px; height: 12px; border-radius: 6px; border: 2px solid var(--akzent); }
  .punkte .voll { background: var(--akzent); }
</style>
