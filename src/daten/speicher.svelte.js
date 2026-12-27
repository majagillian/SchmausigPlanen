// Zentraler Speicher der App. Im Prototyp liegen alle Daten nur im Arbeitsspeicher.
// In Phase 4 rufen dieselben Funktionen Supabase auf; die Screens bleiben gleich.
import { beispieldaten } from './beispieldaten.js';
import { neuBerechnen, leerePosition } from '../logik/mengen.js';
import { limitFuer } from '../logik/limit.js';
import { brauchtFreigabe } from '../logik/richtwerte.js';

export const s = $state({
  ...beispieldaten(),
  ich: null, // Kennung der angemeldeten Person
  meldung: null, // { text, art: 'ok' | 'fehler' }
  demo: 'normal', // nur Prototyp: normal | laden | leer | fehler
});

let zaehler = 0;
const neueId = () => `neu-${++zaehler}`;
const zufallscode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'[b % 56]).join('');

export function melden(text, art = 'ok') {
  s.meldung = { text, art };
}
// Regelverstoß: verständliche Meldung zeigen und abbrechen
function ablehnen(text) {
  melden(text, 'fehler');
  return false;
}

export function zuruecksetzen() {
  Object.assign(s, beispieldaten(), { demo: 'normal' });
  melden('Beispieldaten zurückgesetzt.');
}

// ---------- Lesen ----------
export const person = (id) => s.personen.find((p) => p.id === id);
export const ich = () => person(s.ich);
export const eventHolen = (id) => s.events.find((e) => e.id === id);
export const mitgliedschaft = (eventId, personId = s.ich) => s.mitglieder.find((m) => m.eventId === eventId && m.personId === personId);
export const dabei = (eventId) => s.mitglieder.filter((m) => m.eventId === eventId && m.status === 'dabei').map((m) => person(m.personId));
export const eingeladen = (eventId) => s.mitglieder.filter((m) => m.eventId === eventId && m.status === 'eingeladen').map((m) => person(m.personId));
export const positionenVon = (eventId) => (s.demo === 'leer' ? [] : s.positionen.filter((p) => p.eventId === eventId));
export const meinePositionen = (eventId, personId = s.ich) => positionenVon(eventId).filter((p) => p.verantwortlich === personId);
export const limit = (event) => limitFuer(event, positionenVon(event.id).length);
export const istOrganisator = (event) => event.organisator === s.ich;
export const hatFreigegeben = (eventId, personId = s.ich) => s.freigaben.some((f) => f.eventId === eventId && f.personId === personId);
export const wurdeErinnert = (eventId, personId = s.ich) => s.erinnerungen.some((e) => e.eventId === eventId && e.personId === personId);

export function meineEvents(status = 'dabei') {
  if (s.demo === 'leer') return [];
  const ids = s.mitglieder.filter((m) => m.personId === s.ich && m.status === status).map((m) => m.eventId);
  return s.events.filter((e) => ids.includes(e.id)).sort((a, b) => (a.datum + a.uhrzeit).localeCompare(b.datum + b.uhrzeit));
}

// Darf ich die Liste dieses Events ergänzen?
export function darfErgaenzen(event) {
  if (istOrganisator(event)) return true;
  // Raclette und Grillen: nach der Freigabe ändert nur noch der Organisator
  return brauchtFreigabe(event.essensart) ? event.status === 'freigabe' : true;
}
export function darfBearbeiten(event, position) {
  if (istOrganisator(event)) return true;
  const fremdVergeben = position.verantwortlich && position.verantwortlich !== s.ich;
  return position.erstelltVon === s.ich && !fremdVergeben && darfErgaenzen(event);
}

// ---------- Konto ----------
export function anmelden(email) {
  const p = s.personen.find((x) => x.email === email.trim().toLowerCase());
  if (!p) return false;
  s.ich = p.id;
  return true;
}
export function abmelden() {
  s.ich = null;
}
export function profilSpeichern(aenderung) {
  Object.assign(ich(), aenderung);
}

// ---------- Event ----------
export function eventSpeichern(entwurf) {
  let event = entwurf.id && eventHolen(entwurf.id);
  if (event) {
    const artGewechselt = event.essensart !== entwurf.essensart;
    Object.assign(event, entwurf);
    if (artGewechselt) {
      event.status = brauchtFreigabe(event.essensart) ? 'entwurf' : 'verteilung';
      event.geloescht = [];
      s.freigaben = s.freigaben.filter((f) => f.eventId !== event.id);
    }
  } else {
    const id = neueId();
    s.events.push({
      ...entwurf, id, organisator: s.ich, limitManuell: null, geloescht: [], einladung: zufallscode(),
      status: brauchtFreigabe(entwurf.essensart) ? 'entwurf' : 'verteilung',
    });
    s.mitglieder.push({ eventId: id, personId: s.ich, status: 'dabei' });
    event = eventHolen(id);
  }
  vorschlaegeAktualisieren(event);
  return event.id;
}

export function vorschlaegeAktualisieren(event) {
  const eigene = s.positionen.filter((p) => p.eventId === event.id);
  s.positionen = [...s.positionen.filter((p) => p.eventId !== event.id), ...neuBerechnen($state.snapshot(event), eigene, neueId)];
}

export function eventLoeschen(id) {
  for (const liste of ['positionen', 'mitglieder', 'freigaben', 'erinnerungen']) s[liste] = s[liste].filter((x) => x.eventId !== id);
  s.events = s.events.filter((e) => e.id !== id);
}

// ---------- Einladung ----------
export function einladen(eventId, personIds) {
  for (const personId of personIds) if (!mitgliedschaft(eventId, personId)) s.mitglieder.push({ eventId, personId, status: 'eingeladen' });
  melden(personIds.length === 1 ? `${person(personIds[0]).name} ist eingeladen.` : `${personIds.length} Personen sind eingeladen.`);
}
export function beitreten(eventId) {
  const m = mitgliedschaft(eventId);
  if (m) m.status = 'dabei';
  else s.mitglieder.push({ eventId, personId: s.ich, status: 'dabei' });
  melden('Du bist dabei. Schön!');
}
export function absagen(eventId) {
  s.mitglieder = s.mitglieder.filter((m) => !(m.eventId === eventId && m.personId === s.ich));
  melden('Einladung abgelehnt.');
}
export function linkErneuern(event) {
  event.einladung = zufallscode();
  melden('Neuer Link erstellt. Der alte Link funktioniert nicht mehr.');
}

// ---------- Freigabe (Raclette und Grillen) ----------
export function freigabeStarten(event) {
  if (dabei(event.id).length < 2) return ablehnen('Noch ist niemand außer dir dabei. Lade zuerst Unterstützer:innen ein.');
  if (!positionenVon(event.id).length) return ablehnen('Die Liste ist leer. Füge zuerst eine Position hinzu.');
  event.status = 'freigabe';
  freigeben(event); // wer die Freigabe startet, hat die Liste geprüft
  melden('Freigabe gestartet. Alle können die Liste jetzt prüfen.');
  return true;
}
export function freigeben(event) {
  if (!hatFreigegeben(event.id)) s.freigaben.push({ eventId: event.id, personId: s.ich });
  s.erinnerungen = s.erinnerungen.filter((e) => !(e.eventId === event.id && e.personId === s.ich));
  if (dabei(event.id).every((p) => hatFreigegeben(event.id, p.id))) {
    event.status = 'verteilung';
    melden('Alle haben freigegeben. Ihr könnt jetzt Besorgungen übernehmen.');
  } else melden('Danke, du hast die Liste freigegeben.');
}
export function erinnern(event, personId) {
  if (!wurdeErinnert(event.id, personId)) s.erinnerungen.push({ eventId: event.id, personId });
  melden(`${person(personId).name} sieht die Erinnerung beim nächsten Öffnen der App.`);
}

// ---------- Positionen ----------
export function positionSpeichern(event, daten) {
  const spaeter = brauchtFreigabe(event.essensart) && event.status === 'verteilung';
  const p = daten.id && s.positionen.find((x) => x.id === daten.id);
  if (p) Object.assign(p, daten, { manuell: true, spaeterGeaendert: spaeter, mengeNeu: Boolean(p.verantwortlich) && p.verantwortlich !== s.ich });
  else s.positionen.push({ ...leerePosition(event.id), ...daten, id: neueId(), manuell: true, erstelltVon: s.ich, spaeterGeaendert: spaeter });
  melden(p ? 'Änderung gespeichert.' : `„${daten.name}“ steht jetzt auf der Liste.`);
}
export function positionLoeschen(event, position) {
  if (position.schluessel) event.geloescht.push(position.schluessel);
  s.positionen = s.positionen.filter((p) => p.id !== position.id);
  melden(`„${position.name}“ wurde gelöscht.`);
}

// Gemeinsame Prüfung für Übernehmen und Zuweisen (in Phase 4 zusätzlich in der Datenbank)
function vergeben(event, position, personId) {
  if (event.status !== 'verteilung') return ablehnen('Die Liste ist noch nicht von allen freigegeben.');
  if (position.verantwortlich) return ablehnen(`„${position.name}“ hat schon ${person(position.verantwortlich).name} übernommen. Wähle eine andere Position.`);
  const max = limit(event);
  if (meinePositionen(event.id, personId).length >= max) {
    return ablehnen(
      personId === s.ich
        ? `Du hast schon ${max} von ${max} ausgewählt. Trage dich zuerst bei einer anderen Position aus.`
        : `${person(personId).name} hat schon ${max} von ${max}. Wähle jemand anderen oder erhöhe das Limit.`
    );
  }
  position.verantwortlich = personId;
  return true;
}
export function uebernehmen(event, position) {
  if (vergeben(event, position, s.ich)) melden(`Du bringst „${position.name}“ mit.`);
}
export function zuweisen(event, position, personId) {
  const ok = vergeben(event, position, personId);
  if (ok) melden(`${person(personId).name} bringt „${position.name}“ mit.`);
  return ok;
}
export function austragen(position) {
  Object.assign(position, { verantwortlich: null, besorgt: false, mengeNeu: false });
  melden(`„${position.name}“ ist wieder offen.`);
}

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
export function abweichungenUebernehmen(event) {
  for (const a of abweichungen(event)) {
    if (a.typ === 'ernaehrung') event.ernaehrung[a.name] = a.ist;
    else {
      const vorhanden = event.allergien.find((x) => x.name === a.name);
      if (vorhanden) vorhanden.anzahl = a.ist;
      else event.allergien.push({ name: a.name, anzahl: a.ist });
    }
  }
  vorschlaegeAktualisieren(event);
  melden('Zahlen übernommen und Mengen neu berechnet.');
}
