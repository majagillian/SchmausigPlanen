<script>
  // Dialog auf Basis von <dialog>: Fokus und Escape-Taste übernimmt der Browser
  import Symbol from './Symbol.svelte';
  let { titel, schliessen, children } = $props();
  let element = $state();
  const id = $props.id();
  $effect(() => {
    element.showModal();
  });
</script>

<dialog bind:this={element} aria-labelledby={id} oncancel={(e) => { e.preventDefault(); schliessen(); }}>
  <div class="kopf">
    <h2 {id}>{titel}</h2>
    <button aria-label="Schließen" onclick={schliessen}><Symbol name="zu" /></button>
  </div>
  {@render children()}
</dialog>

<style>
  dialog { width: min(520px, 100%); max-width: 100%; max-height: 92dvh; margin: auto auto 0; padding: 20px; border: 0; border-radius: 24px 24px 0 0; color: var(--text); overflow-y: auto; }
  dialog::backdrop { background: rgb(41 37 36 / 0.55); }
  .kopf { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; }
  .kopf button { display: grid; place-items: center; flex: none; width: 44px; height: 44px; border: 0; border-radius: 12px; background: var(--hintergrund); }
  @media (min-width: 700px) { dialog { margin: auto; border-radius: 24px; padding: 26px; } }
</style>
