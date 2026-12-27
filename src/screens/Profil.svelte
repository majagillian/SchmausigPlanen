<script>
  import Chips from '../komponenten/Chips.svelte';
  import Eingabefeld from '../komponenten/Eingabefeld.svelte';
  import Symbol from '../komponenten/Symbol.svelte';
  import { ALLERGIEN, ERNAEHRUNGSWEISEN } from '../logik/richtwerte.js';
  import { abmelden, ich, profilSpeichern, s } from '../daten/speicher.svelte.js';

  let name = $state(ich().name);
  let ernaehrung = $state(ich().ernaehrung);
  let allergien = $state([...ich().allergien]);
  let einwilligung = $state(ich().einwilligung);
  let fehler = $state({});

  function speichern(e) {
    e.preventDefault();
    fehler = {
      name: name.trim() ? '' : 'Dein Name fehlt. Trage ein, wie deine Freunde dich nennen.',
      einwilligung: !einwilligung && (ernaehrung !== 'alles' || allergien.length) ? 'Setze den Haken, damit wir deine Angaben speichern dürfen.' : '',
    };
    if (fehler.name || fehler.einwilligung) return;
    profilSpeichern({ name: name.trim(), ernaehrung, allergien: [...allergien], einwilligung }, 'Dein Profil ist gespeichert.');
  }
  function angabenLoeschen() {
    ernaehrung = 'alles';
    allergien = [];
    einwilligung = false;
    profilSpeichern({ name: ich().name, ernaehrung, allergien, einwilligung }, 'Deine Angaben zu Ernährung und Allergien sind gelöscht.');
  }
</script>

<div class="stapel weit profil">
  <h1>Dein Profil</h1>
  <form class="stapel weit" onsubmit={speichern} novalidate>
    <Eingabefeld name="Name" bind:wert={name} fehler={fehler.name} hilfe="So sehen dich deine Freunde" autocomplete="given-name" />
    {#if !ich().einwilligung}
      <p class="hinweis"><Symbol name="info" /><span>Du hast noch nichts zu deiner Ernährung angegeben. Die Angaben sind freiwillig und helfen beim Planen.</span></p>
    {/if}
    <Chips titel="Wie ernährst du dich?" optionen={ERNAEHRUNGSWEISEN} bind:wert={ernaehrung} einzeln />
    <Chips titel="Welche Lebensmittel verträgst du nicht?" optionen={ALLERGIEN.map((a) => ({ id: a, name: a }))} bind:wert={allergien} />
    <div class="stapel eng">
      <label class="einwilligung">
        <input type="checkbox" bind:checked={einwilligung} aria-describedby={fehler.einwilligung ? 'einwilligung-fehler' : undefined} />
        <span>Meine Angaben dürfen gespeichert werden. In Events, an denen ich teilnehme, sieht sie die organisierende Person mit meinem Namen. Alle anderen sehen nur Summen.</span>
      </label>
      {#if fehler.einwilligung}<p class="feldfehler" id="einwilligung-fehler" role="alert"><Symbol name="warnung" />{fehler.einwilligung}</p>{/if}
    </div>
    <div class="reihe">
      <button class="knopf">Speichern</button>
      <button type="button" class="knopf schlicht" onclick={angabenLoeschen}><Symbol name="muell" />Angaben löschen</button>
    </div>
  </form>
  <section class="stapel eng">
    <h2>Konto</h2>
    <div class="karte stapel">
      <p><span class="leise">Angemeldet als</span><br /><strong>{s.benutzername}</strong></p>
      <div class="reihe">
        <button class="knopf zweit" onclick={() => (s.passwortAendern = true)}>Passwort ändern</button>
        <button class="knopf zweit" onclick={abmelden}>Abmelden</button>
      </div>
    </div>
  </section>
</div>

<style>
  .profil { max-width: 620px; margin: 0 auto; }
  .einwilligung { display: flex; gap: 14px; align-items: flex-start; padding: 6px 0; cursor: pointer; }
  .einwilligung input { flex: none; width: 26px; height: 26px; margin: 0; accent-color: var(--primaer); }
</style>
