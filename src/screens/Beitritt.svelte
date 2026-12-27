<script>
  // Einladung ansehen und annehmen.
  // #/beitreten/CODE kommt aus einem Link, #/einladung/ID aus einer persönlichen Einladung.
  import Symbol from '../komponenten/Symbol.svelte';
  import Zustand from '../komponenten/Zustand.svelte';
  import { datumLang } from '../logik/format.js';
  import { essensartName } from '../logik/richtwerte.js';
  import { absagen, beitreten, einladungAnsehen, ich, mitgliedschaft } from '../daten/speicher.svelte.js';
  import { gehe } from '../router.svelte.js';

  let { teile } = $props();
  const ziel = teile[0] === 'einladung' ? { p_event: teile[1] } : { p_code: teile[1] };
  let event = $state(null);
  let stand = $state('laden'); // laden | bereit | ungueltig | fehler

  async function laden() {
    stand = 'laden';
    try {
      event = await einladungAnsehen(ziel);
      if (event?.dabei) gehe(`event/${event.id}`); // schon dabei: direkt ins Event
      else stand = event ? 'bereit' : 'ungueltig';
    } catch (fehler) {
      // 22P02: Die Kennung in der Adresse ist unvollständig
      stand = fehler.code === '22P02' ? 'ungueltig' : 'fehler';
    }
  }
  laden();
</script>

{#if stand === 'laden'}
  <h1 class="nur-vorlesen">Einladung</h1>
  <Zustand art="laden" />
{:else if stand === 'fehler'}
  <h1 class="nur-vorlesen">Fehler</h1>
  <Zustand art="fehler" titel="Das konnten wir nicht laden" text="Prüfe deine Internetverbindung und versuche es noch einmal.">
    <button class="knopf" onclick={laden}>Noch einmal versuchen</button>
  </Zustand>
{:else if stand === 'ungueltig'}
  <h1 class="nur-vorlesen">Einladung ungültig</h1>
  <Zustand art="fehler" titel="Diese Einladung gilt nicht mehr" text="Der Link wurde erneuert oder ist unvollständig. Bitte die Person, die dich eingeladen hat, um einen neuen Link.">
    <a class="knopf" href="#/start">Zur Startseite</a>
  </Zustand>
{:else}
  <div class="stapel weit mitte">
    <div class="kopf">
      <span class="bild"><Symbol name={event.essensart} groesse={64} /></span>
      <p>{event.organisator} lädt dich ein:</p>
      <h1>{event.titel}</h1>
    </div>
    <ul class="karte stapel eng">
      <li><Symbol name="kalender" />{datumLang(event.datum)}</li>
      <li><Symbol name="uhr" />{event.uhrzeit} Uhr</li>
      <li><Symbol name="ort" />{event.ort}</li>
      <li><Symbol name="leute" />{essensartName(event.essensart)} für {event.gaeste} Gäste</li>
    </ul>
    <p>
      Wenn du beitrittst, sieht {event.organisator} deine Angaben zu Ernährung und Allergien.
      {#if !ich().einwilligung}Du hast noch nichts angegeben. Das kannst du danach im Profil tun.{/if}
      Alle anderen sehen nur Summen ohne Namen.
    </p>
    <div class="stapel eng">
      <button class="knopf breit" onclick={async () => (await beitreten(ziel)) && gehe(`event/${event.id}`)}>Ich bin dabei</button>
      <button class="knopf schlicht breit" onclick={async () => { if (!mitgliedschaft(event.id) || (await absagen(event.id))) gehe('start'); }}>Ablehnen</button>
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
