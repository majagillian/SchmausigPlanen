<script>
  // Textfeld mit Beschriftung, Hilfetext und Fehlermeldung
  import Symbol from './Symbol.svelte';
  let { name, wert = $bindable(), typ = 'text', hilfe = '', fehler = '', ...rest } = $props();
  const id = $props.id();
</script>

<div class="feld">
  <label for={id}>{name}</label>
  {#if hilfe}<span class="leise" id="{id}-hilfe">{hilfe}</span>{/if}
  <input {id} type={typ} bind:value={wert} aria-invalid={fehler ? 'true' : undefined} aria-describedby="{hilfe ? `${id}-hilfe` : ''} {fehler ? `${id}-fehler` : ''}" {...rest} />
  {#if fehler}<span class="feldfehler" id="{id}-fehler"><Symbol name="warnung" />{fehler}</span>{/if}
</div>
