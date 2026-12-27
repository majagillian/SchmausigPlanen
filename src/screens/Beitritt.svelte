<script>
  // Einladung ansehen und annehmen, per Link oder vom Dashboard aus
  import Symbol from '../komponenten/Symbol.svelte';
  import Zustand from '../komponenten/Zustand.svelte';
  import { datumLang } from '../logik/format.js';
  import { essensartName } from '../logik/richtwerte.js';
  import { absagen, beitreten, ich, mitgliedschaft, person, s } from '../daten/speicher.svelte.js';
  import { gehe } from '../router.svelte.js';

  let { teile } = $props();
  const event = $derived(s.events.find((e) => e.einladung === teile[1]));
  // Wer schon dabei ist, landet direkt im Event
  $effect(() => {
    if (event && mitgliedschaft(event.id)?.status === 'dabei') gehe(`event/${event.id}`);
  });
</script>

{#if !event}
  <h1 class="nur-vorlesen">Einladung ungültig</h1>
  <Zustand art="fehler" titel="Dieser Einladungslink gilt nicht mehr" text="Er wurde erneuert oder ist unvollständig. Bitte die Person, die dich eingeladen hat, um den neuen Link.">
    <a class="knopf" href="#/start">Zur Startseite</a>
  </Zustand>
{:else}
  <div class="stapel weit mitte">
    <div class="kopf">
      <span class="bild"><Symbol name={event.essensart} groesse={64} /></span>
      <p>{person(event.organisator).name} lädt dich ein:</p>
      <h1>{event.titel}</h1>
    </div>
    <ul class="karte stapel eng">
      <li><Symbol name="kalender" />{datumLang(event.datum)}</li>
      <li><Symbol name="uhr" />{event.uhrzeit} Uhr</li>
      <li><Symbol name="ort" />{event.ort}</li>
      <li><Symbol name="leute" />{essensartName(event.essensart)} für {event.gaeste} Gäste</li>
    </ul>
    <p>
      Wenn du beitrittst, sieht {person(event.organisator).name} deine Angaben zu Ernährung und Allergien.
      {#if !ich().einwilligung}Du hast noch nichts angegeben. Das kannst du danach im Profil tun.{/if}
      Alle anderen sehen nur Summen ohne Namen.
    </p>
    <div class="stapel eng">
      <button class="knopf breit" onclick={() => { beitreten(event.id); gehe(`event/${event.id}`); }}>Ich bin dabei</button>
      <button class="knopf schlicht breit" onclick={() => { absagen(event.id); gehe('start'); }}>Ablehnen</button>
    </div>
  </div>
{/if}

<style>
  .mitte { max-width: 460px; margin: 0 auto; }
  .kopf { display: grid; justify-items: center; gap: 8px; text-align: center; }
  .bild { display: grid; place-items: center; width: 116px; height: 116px; border-radius: 38px; background: var(--primaer-hell); color: var(--primaer); }
  li { display: flex; align-items: center; gap: 12px; }
  li :global(svg) { color: var(--primaer); }
</style>
