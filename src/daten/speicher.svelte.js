// Zentraler Speicher der App: lädt Daten aus Supabase und führt alle Aktionen aus.
// Die Regeln (Limit, Doppelbelegung, Freigabe) prüft die Datenbank, siehe supabase/migrations.
import { eingerichtet, supabase } from './supabase.js';
import { alsAdresse, alsBenutzername } from '../logik/benutzer.js';
import { vorschlaege } from '../logik/mengen.js';
import { limitFuer } from '../logik/limit.js';
import { brauchtFreigabe } from '../logik/richtwerte.js';

const leereDaten = () => ({ personen: [], events: [], mitglieder: [], positionen: [], freigaben: [], erinnerungen: [] });

export const s = $state({
  ...leereDaten(),
  ich: null, // Kennung der angemeldeten Person
  benutzername: '',
  meldung: null, // { text, art: 'ok' | 'fehler' }
  stand: 'start', // start | abgemeldet | laden | bereit | fehler
  beschaeftigt: false, // gerade läuft eine Aktion
  passwortAendern: false,
});

export function melden(text, art = 'ok') {
  s.meldung = { text, art };
}

// ---------- Laden ----------
// Macht aus Datenbank-Fehlern verständliche Sätze. P0001 sind unsere eigenen Meldungen aus der Datenbank.
function fehlerText(fehler) {
  if (fehler?.code === 'P0001') return fehler.message;
  if (!navigator.onLine || /fetch|network/i.test(fehler?.message ?? '')) return 'Keine Verbindung. Prüfe dein Internet und versuche es noch einmal.';
  if (fehler?.code === 'PGRST301' || fehler?.code === 'PGRST303') return 'Deine Anmeldung ist abgelaufen. Melde dich bitte neu an.';
  return 'Das hat nicht geklappt. Lade die Seite neu und versuche es noch einmal.';
}

let ladeNummer = 0;
export async function datenLaden() {
  const nummer = ++ladeNummer;
  const lesen = async (tabelle, sortierung) => {
    let abfrage = supabase.from(tabelle).select('*');
    for (const spalte of sortierung ?? []) abfrage = abfrage.order(spalte);
    const { data, error } = await abfrage;
    if (error) throw error;
    return data;
  };
  try {
    const [profile, ernaehrung, events, eventErnaehrung, einladungen, mitglieder, positionen, freigaben, erinnerungen] = await Promise.all([
      lesen('profile', ['name']), lesen('ernaehrungsprofile'), lesen('events', ['datum', 'uhrzeit']), lesen('event_ernaehrung', ['name']), lesen('einladungen'),
      lesen('mitglieder'), lesen('positionen', ['reihenfolge', 'erstellt_am']), lesen('freigaben'), lesen('erinnerungen'),
    ]);
    if (nummer !== ladeNummer || !s.ich) return true; // inzwischen neu geladen oder abgemeldet

    const paar = (x) => ({ eventId: x.event_id, personId: x.person_id });
    s.personen = profile.map((p) => {
      const e = ernaehrung.find((x) => x.person_id === p.id);
      return { id: p.id, name: p.name, passwortGeaendert: p.passwort_geaendert, ernaehrung: e?.ernaehrung ?? 'alles', allergien: e?.allergien ?? [], einwilligung: Boolean(e) };
    });
    s.events = events.map((e) => {
      const angaben = eventErnaehrung.filter((x) => x.event_id === e.id);
      const anzahl = (name) => angaben.find((x) => x.typ === 'ernaehrung' && x.name === name)?.anzahl ?? 0;
      return {
        id: e.id, organisator: e.organisator, titel: e.titel, datum: e.datum, uhrzeit: e.uhrzeit.slice(0, 5), ort: e.ort, essensart: e.essensart,
        gaeste: e.gaeste, unterstuetzer: e.unterstuetzer, kategorien: e.kategorien, status: e.status, limitManuell: e.limit_manuell,
        ernaehrung: { vegetarisch: anzahl('vegetarisch'), vegan: anzahl('vegan'), pesketarisch: anzahl('pesketarisch') },
        allergien: angaben.filter((x) => x.typ === 'allergie').map((x) => ({ name: x.name, anzahl: x.anzahl })),
        einladung: einladungen.find((x) => x.event_id === e.id)?.code ?? null, // nur für den Organisator
      };
    });
    s.mitglieder = mitglieder.map((m) => ({ ...paar(m), status: m.status }));
    s.positionen = positionen.map((p) => ({
      id: p.id, eventId: p.event_id, name: p.name, kategorie: p.kategorie, menge: Number(p.menge), einheit: p.einheit, kennzeichen: p.kennzeichen,
      allergene: p.allergene, hinweis: p.hinweis, erstelltVon: p.erstellt_von, verantwortlich: p.verantwortlich, besorgt: p.besorgt,
      mengeNeu: p.menge_neu, spaeterGeaendert: p.spaeter_geaendert,
      geaendertVon: p.geaendert_von, vorherName: p.vorher_name, vorherMenge: Number(p.vorher_menge), vorherEinheit: p.vorher_einheit,
    }));
    s.freigaben = freigaben.map(paar);
    s.erinnerungen = erinnerungen.map(paar);
    if (!ich()) throw new Error('Profil fehlt');
    s.stand = 'bereit';
    return true;
  } catch (fehler) {
    console.error(fehler);
    // Beim stillen Aktualisieren die vorhandene Ansicht stehen lassen
    if (nummer === ladeNummer && s.stand !== 'bereit') s.stand = 'fehler';
    return false;
  }
}

export function nochmalLaden() {
  s.stand = 'laden';
  datenLaden();
}

// Beim Start: gespeicherte Anmeldung prüfen und auf Änderungen reagieren
export function starten() {
  if (!eingerichtet) {
    s.stand = 'abgemeldet';
    return;
  }
  supabase.auth.onAuthStateChange((_, sitzung) => {
    const id = sitzung?.user?.id ?? null;
    if (id && id === s.ich) return;
    Object.assign(s, leereDaten(), { ich: id, benutzername: alsBenutzername(sitzung?.user?.email ?? ''), stand: id ? 'laden' : 'abgemeldet', passwortAendern: false });
    // Supabase wartet auf diese Funktion, deshalb das Laden erst danach starten
    if (id) setTimeout(datenLaden);
  });
  // Änderungen der anderen nachladen: beim Zurückkehren und alle 30 Sekunden
  const auffrischen = () => {
    if (document.visibilityState === 'visible' && s.stand === 'bereit' && !s.beschaeftigt) datenLaden();
  };
  document.addEventListener('visibilitychange', auffrischen);
  setInterval(auffrischen, 30000);
}

// Führt eine Datenbank-Funktion aus, lädt danach neu und meldet das Ergebnis.
// Gibt bei Erfolg true oder den Rückgabewert zurück, sonst false.
async function aktion(name, werte, erfolg) {
  if (s.beschaeftigt) return false; // Doppelklick
  s.beschaeftigt = true;
  try {
    const { data, error } = await supabase.rpc(name, werte);
    if (error) {
      melden(fehlerText(error), 'fehler');
      await datenLaden();
      return false;
    }
    await datenLaden();
    if (erfolg) melden(typeof erfolg === 'function' ? erfolg() : erfolg);
    return data || true;
  } catch (fehler) {
    melden(fehlerText(fehler), 'fehler');
    return false;
  } finally {
    s.beschaeftigt = false;
  }
}

// ---------- Lesen ----------
export const person = (id) => s.personen.find((p) => p.id === id) ?? { id, name: 'Jemand', allergien: [], einwilligung: false };
export const ich = () => s.personen.find((p) => p.id === s.ich);
export const eventHolen = (id) => s.events.find((e) => e.id === id);
export const mitgliedschaft = (eventId, personId = s.ich) => s.mitglieder.find((m) => m.eventId === eventId && m.personId === personId);
const mitStatus = (eventId, status) =>
  s.mitglieder.filter((m) => m.eventId === eventId && m.status === status).map((m) => person(m.personId)).sort((a, b) => a.name.localeCompare(b.name, 'de'));
export const dabei = (eventId) => mitStatus(eventId, 'dabei');
export const eingeladen = (eventId) => mitStatus(eventId, 'eingeladen');
export const positionenVon = (eventId) => s.positionen.filter((p) => p.eventId === eventId);
export const meinePositionen = (eventId, personId = s.ich) => positionenVon(eventId).filter((p) => p.verantwortlich === personId);
export const limit = (event) => limitFuer(event, positionenVon(event.id).length);
export const istOrganisator = (event) => event.organisator === s.ich;
export const hatFreigegeben = (eventId, personId = s.ich) => s.freigaben.some((f) => f.eventId === eventId && f.personId === personId);
export const wurdeErinnert = (eventId, personId = s.ich) => s.erinnerungen.some((e) => e.eventId === eventId && e.personId === personId);
export const meineEvents = (status = 'dabei') => s.events.filter((e) => mitgliedschaft(e.id)?.status === status);

// Darf ich die Liste dieses Events ergänzen? (Die Datenbank prüft das noch einmal.)
export function darfErgaenzen(event) {
  if (istOrganisator(event)) return true;
  // Raclette und Grillen: nach der Freigabe ändert nur noch der Organisator
  return brauchtFreigabe(event.essensart) ? event.status === 'freigabe' : true;
}
// Ändern dürfen alle, solange die Liste offen ist und niemand anderes die Position übernommen hat
export function darfBearbeiten(event, position) {
  if (istOrganisator(event)) return true;
  const fremdVergeben = position.verantwortlich && position.verantwortlich !== s.ich;
  return !fremdVergeben && darfErgaenzen(event);
}
// Löschen nur der Organisator oder wer die Position ergänzt hat
export const darfLoeschen = (event, position) => istOrganisator(event) || (position.erstelltVon === s.ich && darfBearbeiten(event, position));

// ---------- Konto ----------
// Gibt bei Erfolg '' zurück, sonst den Fehlertext
export async function anmelden(benutzername, passwort) {
  if (!eingerichtet) return 'Die App ist noch nicht mit der Datenbank verbunden.';
  const { error } = await supabase.auth.signInWithPassword({ email: alsAdresse(benutzername), password: passwort });
  if (!error) return '';
  if (error.code === 'invalid_credentials') return 'Benutzername oder Passwort stimmt nicht. Prüfe beides und versuche es noch einmal.';
  if (error.status === 429) return 'Zu viele Versuche. Warte ein paar Minuten und versuche es dann noch einmal.';
  if (error.code === 'email_not_confirmed') return 'Dieses Konto ist noch nicht bestätigt. Sag der Person Bescheid, die es angelegt hat.';
  return fehlerText(error);
}
export async function abmelden() {
  // „local“ meldet nur dieses Gerät ab
  await supabase.auth.signOut({ scope: 'local' });
}
export async function passwortSpeichern(passwort, name) {
  const { error } = await supabase.auth.updateUser({ password: passwort });
  if (error) {
    if (error.code === 'same_password') return 'Das ist dein bisheriges Passwort. Wähle ein anderes.';
    if (error.code === 'weak_password') return 'Das Passwort ist zu einfach. Nimm ein längeres mit Buchstaben und Zahlen.';
    if (error.code === 'reauthentication_needed') return 'Melde dich ab und neu an. Ändere danach das Passwort.';
    return fehlerText(error);
  }
  const ok = await aktion('erste_anmeldung_abschliessen', { p_name: name }, 'Dein Passwort ist gespeichert.');
  if (ok) s.passwortAendern = false;
  return ok ? '' : 'Dein Passwort ist geändert, aber dein Name wurde nicht gespeichert. Versuche es noch einmal mit einem anderen Passwort oder melde dich neu an.';
}
export const profilSpeichern = (p, erfolg) =>
  aktion('profil_speichern', { p_name: p.name, p_ernaehrung: p.ernaehrung, p_allergien: $state.snapshot(p.allergien), p_einwilligung: p.einwilligung }, erfolg);

// ---------- Event ----------
export async function eventSpeichern(entwurf) {
  const daten = {
    titel: entwurf.titel, datum: entwurf.datum, uhrzeit: entwurf.uhrzeit, ort: entwurf.ort, essensart: entwurf.essensart, gaeste: entwurf.gaeste,
    unterstuetzer: entwurf.unterstuetzer, kategorien: entwurf.kategorien,
    ernaehrung: [
      ...Object.entries(entwurf.ernaehrung).map(([name, anzahl]) => ({ typ: 'ernaehrung', name, anzahl })),
      ...entwurf.allergien.map((a) => ({ typ: 'allergie', name: a.name, anzahl: a.anzahl })),
    ],
  };
  // Die Mengen berechnet die App aus src/logik/richtwerte.js, den Abgleich macht die Datenbank
  return aktion('event_speichern', { p_event: entwurf.id ?? null, p_daten: daten, p_vorschlaege: vorschlaege(entwurf) });
}
export const eventLoeschen = (id) => aktion('event_loeschen', { p_event: id }, 'Event gelöscht.');
export const limitSetzen = (event, wert) =>
  aktion('limit_setzen', { p_event: event.id, p_limit: wert }, wert ? `Das Limit ist jetzt ${wert}.` : 'Das Limit wird wieder automatisch berechnet.');

// ---------- Einladung ----------
export const einladen = (eventId, personIds) =>
  aktion('personen_einladen', { p_event: eventId, p_personen: personIds }, personIds.length === 1 ? `${person(personIds[0]).name} ist eingeladen.` : `${personIds.length} Personen sind eingeladen.`);
export const linkErneuern = (event) => aktion('link_erneuern', { p_event: event.id }, 'Neuer Link erstellt. Der alte Link funktioniert nicht mehr.');
// ziel ist { p_code } bei einem Link oder { p_event } bei einer persönlichen Einladung
export async function einladungAnsehen(ziel) {
  const { data, error } = await supabase.rpc('einladung_ansehen', ziel);
  if (error) throw error;
  return data;
}
export const beitreten = (ziel) => aktion('beitreten', ziel, 'Du bist dabei. Schön!');
export const absagen = (eventId) => aktion('einladung_ablehnen', { p_event: eventId }, 'Einladung abgelehnt.');

// ---------- Freigabe (Raclette und Grillen) ----------
const freigabeMeldung = (id) => () =>
  eventHolen(id)?.status === 'verteilung' ? 'Alle haben freigegeben. Ihr könnt jetzt Besorgungen übernehmen.' : 'Danke, du hast die Liste freigegeben.';
export const freigabeStarten = (event) => aktion('freigabe_starten', { p_event: event.id }, 'Freigabe gestartet. Alle können die Liste jetzt prüfen.');
export const freigeben = (event) => aktion('liste_freigeben', { p_event: event.id }, freigabeMeldung(event.id));
export const erinnern = (event, personId) =>
  aktion('erinnern', { p_event: event.id, p_person: personId }, `${person(personId).name} sieht die Erinnerung beim nächsten Öffnen der App.`);

// ---------- Positionen ----------
export const positionSpeichern = (event, p) =>
  aktion(
    'position_speichern',
    { p_event: event.id, p_position: p.id ?? null, p_name: p.name, p_kategorie: p.kategorie, p_menge: p.menge, p_einheit: p.einheit, p_kennzeichen: p.kennzeichen, p_allergene: p.allergene },
    p.id ? 'Änderung gespeichert.' : `„${p.name}“ steht jetzt auf der Liste.`
  );
export const positionLoeschen = (p) => aktion('position_loeschen', { p_position: p.id }, `„${p.name}“ wurde gelöscht.`);
export const uebernehmen = (p) => aktion('position_uebernehmen', { p_position: p.id }, `Du bringst „${p.name}“ mit.`);
export const zuweisen = (p, personId) => aktion('position_zuweisen', { p_position: p.id, p_person: personId }, `${person(personId).name} bringt „${p.name}“ mit.`);
export const austragen = (p) => aktion('position_austragen', { p_position: p.id }, `„${p.name}“ ist wieder offen.`);
export const besorgtSetzen = (p, besorgt) => aktion('position_besorgt', { p_position: p.id, p_besorgt: besorgt }, besorgt ? `„${p.name}“ ist abgehakt.` : `„${p.name}“ ist nicht mehr abgehakt.`);

// ---------- Ernährung abgleichen ----------
// Zählt die Profilangaben der Beigetretenen und vergleicht sie mit den Zahlen des Organisators
export function abweichungen(event) {
  const leute = dabei(event.id).filter((p) => p.einwilligung);
  const liste = [];
  for (const art of ['vegetarisch', 'vegan', 'pesketarisch']) {
    const ist = leute.filter((p) => p.ernaehrung === art).length;
    if (ist > event.ernaehrung[art]) liste.push({ typ: 'ernaehrung', name: art, ist, geplant: event.ernaehrung[art] });
  }
  for (const name of new Set(leute.flatMap((p) => p.allergien))) {
    const ist = leute.filter((p) => p.allergien.includes(name)).length;
    const geplant = event.allergien.find((a) => a.name === name)?.anzahl ?? 0;
    if (ist > geplant) liste.push({ typ: 'allergie', name, ist, geplant });
  }
  return liste;
}
export async function abweichungenUebernehmen(event) {
  const neu = $state.snapshot(event);
  for (const a of abweichungen(event)) {
    if (a.typ === 'ernaehrung') neu.ernaehrung[a.name] = a.ist;
    else neu.allergien = [...neu.allergien.filter((x) => x.name !== a.name), { name: a.name, anzahl: a.ist }];
  }
  if (await eventSpeichern(neu)) melden('Zahlen übernommen und Mengen neu berechnet.');
}
