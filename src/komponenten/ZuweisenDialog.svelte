<script>
  // Der Organisator weist eine offene Position zu. Das Limit gilt auch hier.
  import Dialog from './Dialog.svelte';
  import { dabei, limit, meinePositionen, zuweisen } from '../daten/speicher.svelte.js';
  let { event, position, schliessen } = $props();
  const max = $derived(limit(event));
</script>

<Dialog titel="Wer bringt „{position.name}“ mit?" {schliessen}>
  <ul class="stapel eng">
    {#each dabei(event.id) as p (p.id)}
      {const anzahl = $derived(meinePositionen(event.id, p.id).length)}
      <li>
        <button class="person" disabled={anzahl >= max} onclick={async () => (await zuweisen(position, p.id)) && schliessen()}>
          <strong>{p.name}</strong><span>{anzahl} von {max}{anzahl >= max ? ', Limit erreicht' : ''}</span>
        </button>
      </li>
    {/each}
  </ul>
</Dialog>

<style>
  .person { width: 100%; min-height: 52px; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 16px; border: 1px solid var(--linie-feld); border-radius: 14px; background: #fff; }
  .person:hover:enabled { background: var(--primaer-hell); border-color: var(--primaer); }
  .person:disabled { border-color: var(--linie); color: var(--sekundaer); cursor: default; }
</style>
