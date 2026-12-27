<script>
  // Mehrfach- oder Einzelauswahl
  import Symbol from './Symbol.svelte';
  let { titel, optionen, wert = $bindable(), einzeln = false, mitSymbol = false } = $props();
  const name = $props.id();
</script>

<fieldset>
  <legend>{titel}</legend>
  <div class="chips">
    {#each optionen as o (o.id)}
      <label class="chip">
        {#if einzeln}
          <input type="radio" {name} value={o.id} bind:group={wert} />
        {:else}
          <input type="checkbox" value={o.id} bind:group={wert} />
        {/if}
        {#if mitSymbol}<Symbol name={o.id} />{/if}
        {o.name}
        <span class="haken"><Symbol name="haken" groesse={18} /></span>
      </label>
    {/each}
  </div>
</fieldset>
