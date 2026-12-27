// Prüft die Regeln in der Datenbank: Zugriffsrechte, Beitritt, Freigabe, Limit und Doppelbelegung
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { vorschlaege } from '../src/logik/mengen.js';
import { limitBerechnen } from '../src/logik/limit.js';
import { PERSON, datenbankStarten } from './hilfe/datenbank.js';

let d;
beforeEach(async () => {
  d = await datenbankStarten();
}, 30000);
afterEach(() => d.beenden());

const angaben = (mehr = {}) => ({
  titel: 'Testessen', datum: '2030-01-10', uhrzeit: '19:00', ort: 'Bei Lena', essensart: 'raclette', gaeste: 10, unterstuetzer: 3,
  kategorien: ['zutaten', 'brot', 'ausstattung'], ernaehrung: { vegetarisch: 0, vegan: 1, pesketarisch: 0 }, ...mehr,
});

// Speichert ein Event mit denselben Vorschlägen, die auch die App berechnet
async function speichern(name, daten, id = null) {
  const ernaehrung = Object.entries(daten.ernaehrung).map(([n, anzahl]) => ({ typ: 'ernaehrung', name: n, anzahl }));
  return d.rpc(name, 'event_speichern', { p_event: id, p_daten: JSON.stringify({ ...daten, ernaehrung }), p_vorschlaege: JSON.stringify(vorschlaege(daten)) });
}
async function beitreten(event, ...namen) {
  const [{ code }] = await d.als('lena', 'select code from public.einladungen where event_id = $1', [event]);
  for (const name of namen) await d.rpc(name, 'beitreten', { p_code: code });
  return code;
}
const liste = (event) => d.als('lena', 'select * from public.positionen where event_id = $1 order by reihenfolge, erstellt_am', [event]);
const status = async (event) => (await d.als('lena', 'select status from public.events where id = $1', [event]))[0].status;
const nehmen = (name, position) => d.rpc(name, 'position_uebernehmen', { p_position: position.id });

// Büffet: Verteilung ist sofort offen
async function bueffet(...namen) {
  const event = await speichern('lena', angaben({ essensart: 'bueffet', kategorien: ['hauptgericht', 'salat', 'brot'] }));
  await beitreten(event, ...namen);
  return event;
}
// Raclette, von allen freigegeben
async function freigegeben() {
  const event = await speichern('lena', angaben());
  await beitreten(event, 'tom');
  await d.rpc('lena', 'freigabe_starten', { p_event: event });
  await d.rpc('tom', 'liste_freigeben', { p_event: event });
  return event;
}

describe('Zugriffsrechte', () => {
  it('Fremde sehen nichts vom Event', async () => {
    await bueffet('tom');
    for (const t of ['events', 'event_ernaehrung', 'einladungen', 'mitglieder', 'positionen', 'freigaben', 'erinnerungen']) expect(await d.anzahl('jonas', t), t).toBe(0);
  });

  it('Unangemeldete dürfen keine Tabelle lesen und keine Funktion aufrufen', async () => {
    const tabellen = (await d.db.query("select tablename from pg_tables where schemaname = 'public'")).rows;
    expect(tabellen.length).toBe(9);
    for (const { tablename } of tabellen) await expect(d.anzahl(null, tablename), tablename).rejects.toThrow('permission denied');
    const offen = await d.db.query("select proname from pg_proc where pronamespace in ('public'::regnamespace, 'privat'::regnamespace) and has_function_privilege('anon', oid, 'execute')");
    expect(offen.rows).toEqual([]);
  });

  it('jede Tabelle hat Row Level Security und ist für die App nur lesbar', async () => {
    const ohne = await d.db.query("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity");
    expect(ohne.rows).toEqual([]);
    const rechte = await d.db.query("select distinct privilege_type from information_schema.role_table_grants where table_schema = 'public' and grantee = 'authenticated'");
    expect(rechte.rows).toEqual([{ privilege_type: 'SELECT' }]);
  });

  it('Allergien mit Namen sieht nur die Person selbst und der Organisator nach dem Beitritt', async () => {
    await d.rpc('tom', 'profil_speichern', { p_name: 'Tom', p_ernaehrung: 'vegan', p_allergien: ['Nüsse'], p_einwilligung: true });
    const event = await bueffet('anna');
    await d.rpc('lena', 'personen_einladen', { p_event: event, p_personen: [PERSON.tom] });
    expect(await d.anzahl('lena', 'ernaehrungsprofile')).toBe(0); // eingeladen reicht nicht
    await d.rpc('tom', 'beitreten', { p_event: event });
    expect(await d.anzahl('lena', 'ernaehrungsprofile')).toBe(1);
    expect(await d.anzahl('anna', 'ernaehrungsprofile')).toBe(0);
    expect(await d.anzahl('tom', 'ernaehrungsprofile')).toBe(1);
  });

  it('ohne Einwilligung werden die Angaben gelöscht', async () => {
    await d.rpc('tom', 'profil_speichern', { p_name: 'Tom', p_ernaehrung: 'vegan', p_allergien: ['Nüsse'], p_einwilligung: true });
    await d.rpc('tom', 'profil_speichern', { p_name: 'Tom', p_ernaehrung: 'alles', p_allergien: [], p_einwilligung: false });
    expect((await d.db.query('select * from public.ernaehrungsprofile')).rows).toEqual([]);
  });

  it('nur der Organisator ändert Event, Limit, Link und Einladungen', async () => {
    const event = await bueffet('tom');
    const verboten = 'Das darf nur die Person, die das Event organisiert.';
    await expect(d.rpc('tom', 'limit_setzen', { p_event: event, p_limit: 9 })).rejects.toThrow(verboten);
    await expect(d.rpc('tom', 'link_erneuern', { p_event: event })).rejects.toThrow(verboten);
    await expect(d.rpc('tom', 'event_loeschen', { p_event: event })).rejects.toThrow(verboten);
    await expect(d.rpc('tom', 'personen_einladen', { p_event: event, p_personen: [PERSON.jonas] })).rejects.toThrow(verboten);
    await expect(speichern('tom', angaben(), event)).rejects.toThrow(verboten);
    await expect(d.rpc('tom', 'position_zuweisen', { p_position: (await liste(event))[0].id, p_person: PERSON.tom })).rejects.toThrow(verboten);
    expect(await d.anzahl('tom', 'einladungen')).toBe(0);
  });
});

describe('Beitritt per Link', () => {
  it('zeigt vorher nur Eckdaten und macht dann zum Mitglied', async () => {
    const event = await bueffet();
    const code = await beitreten(event);
    const vorschau = await d.rpc('tom', 'einladung_ansehen', { p_code: code });
    expect(vorschau).toMatchObject({ id: event, titel: 'Testessen', organisator: 'Lena', dabei: false });
    expect(await d.anzahl('tom', 'positionen')).toBe(0);
    expect(await d.rpc('tom', 'beitreten', { p_code: code })).toBe(event);
    expect(await d.anzahl('tom', 'positionen')).toBeGreaterThan(0);
  });

  it('nach dem Erneuern gilt der alte Link nicht mehr', async () => {
    const event = await bueffet();
    const alt = await beitreten(event);
    await d.rpc('lena', 'link_erneuern', { p_event: event });
    expect(await d.rpc('tom', 'einladung_ansehen', { p_code: alt })).toBeNull();
    await expect(d.rpc('tom', 'beitreten', { p_code: alt })).rejects.toThrow('gilt nicht mehr');
    expect(await beitreten(event, 'tom')).not.toBe(alt);
  });

  it('die Kennung des Events allein reicht nicht zum Beitreten', async () => {
    const event = await bueffet();
    await expect(d.rpc('jonas', 'beitreten', { p_event: event })).rejects.toThrow('gilt nicht mehr');
  });

  it('eine persönliche Einladung lässt sich annehmen oder ablehnen', async () => {
    const event = await bueffet();
    await d.rpc('lena', 'personen_einladen', { p_event: event, p_personen: [PERSON.tom, PERSON.anna] });
    expect(await d.anzahl('tom', 'events')).toBe(1);
    expect(await d.anzahl('tom', 'positionen')).toBe(0);
    await d.rpc('tom', 'beitreten', { p_event: event });
    await d.rpc('anna', 'einladung_ablehnen', { p_event: event });
    expect(await d.anzahl('tom', 'positionen')).toBeGreaterThan(0);
    expect(await d.anzahl('anna', 'events')).toBe(0);
  });
});

describe('Freigabe', () => {
  it('sperrt die Verteilung, bis alle freigegeben haben', async () => {
    const event = await speichern('lena', angaben());
    await beitreten(event, 'tom', 'anna');
    const [position] = await liste(event);
    expect(await status(event)).toBe('entwurf');
    await d.rpc('lena', 'freigabe_starten', { p_event: event });
    await d.rpc('tom', 'liste_freigeben', { p_event: event });
    await expect(nehmen('tom', position)).rejects.toThrow('noch nicht von allen freigegeben');
    await expect(d.rpc('lena', 'position_zuweisen', { p_position: position.id, p_person: PERSON.tom })).rejects.toThrow('noch nicht von allen freigegeben');
    await d.rpc('anna', 'liste_freigeben', { p_event: event });
    expect(await status(event)).toBe('verteilung');
    await nehmen('tom', position);
  });

  it('startet nicht, solange niemand beigetreten ist', async () => {
    const event = await speichern('lena', angaben());
    await expect(d.rpc('lena', 'freigabe_starten', { p_event: event })).rejects.toThrow('niemand außer dir');
  });

  it('eine Erinnerung verschwindet nach der Freigabe', async () => {
    const event = await speichern('lena', angaben());
    await beitreten(event, 'tom', 'anna');
    await d.rpc('lena', 'freigabe_starten', { p_event: event });
    await d.rpc('lena', 'erinnern', { p_event: event, p_person: PERSON.tom });
    expect(await d.anzahl('tom', 'erinnerungen')).toBe(1);
    await d.rpc('tom', 'liste_freigeben', { p_event: event });
    expect(await d.anzahl('tom', 'erinnerungen')).toBe(0);
  });

  it('ein gelöschtes Konto blockiert die Freigabe nicht', async () => {
    const event = await speichern('lena', angaben());
    await beitreten(event, 'tom', 'anna');
    await d.rpc('lena', 'freigabe_starten', { p_event: event });
    await d.rpc('tom', 'liste_freigeben', { p_event: event });
    await d.db.query('delete from auth.users where id = $1', [PERSON.anna]);
    expect(await status(event)).toBe('verteilung');
  });

  it('danach ergänzt nur noch der Organisator, und die Änderung ist markiert', async () => {
    const event = await freigegeben();
    const neu = { p_event: event, p_position: null, p_name: 'Feigensenf', p_kategorie: 'dips', p_menge: 1, p_einheit: 'Stück', p_kennzeichen: '', p_allergene: [] };
    await expect(d.rpc('tom', 'position_speichern', neu)).rejects.toThrow('Die Liste ist freigegeben');
    await d.rpc('lena', 'position_speichern', neu);
    expect((await liste(event)).find((p) => p.name === 'Feigensenf').spaeter_geaendert).toBe(true);
  });

  it('beim Büffet ist sie nicht nötig', async () => expect(await status(await bueffet())).toBe('verteilung'));
});

describe('Positionen gemeinsam bearbeiten', () => {
  const aendern = (name, p, mehr = {}) =>
    d.rpc(name, 'position_speichern', { p_event: p.event_id, p_position: p.id, p_name: p.name, p_kategorie: p.kategorie, p_menge: p.menge, p_einheit: p.einheit, p_kennzeichen: p.kennzeichen, p_allergene: p.allergene, ...mehr });

  it('Raclette: Teilnehmer ändern Name und Menge nur während der Freigabe', async () => {
    const event = await speichern('lena', angaben());
    await beitreten(event, 'tom');
    const [position] = await liste(event);
    await expect(aendern('tom', position, { p_menge: 2000 })).rejects.toThrow('noch im Entwurf');
    await d.rpc('lena', 'freigabe_starten', { p_event: event });
    await aendern('tom', position, { p_menge: 2000, p_name: 'Raclettekäse am Stück' });
    expect((await liste(event))[0]).toMatchObject({
      name: 'Raclettekäse am Stück', menge: '2000', manuell: true, geaendert_von: PERSON.tom, vorher_name: 'Raclettekäse', vorher_menge: position.menge,
    });
    expect(await d.anzahl('lena', 'freigaben')).toBe(1); // erteilte Freigaben bleiben
    await d.rpc('tom', 'liste_freigeben', { p_event: event });
    await expect(aendern('tom', position, { p_menge: 1 })).rejects.toThrow('Die Liste ist freigegeben');
    await aendern('lena', position, { p_menge: 1500 });
  });

  it('Büffet: übernommene Positionen ändern nur diese Person und der Organisator', async () => {
    const event = await bueffet('tom', 'anna');
    const [position] = await liste(event);
    await aendern('anna', position, { p_menge: 700 });
    await nehmen('tom', position);
    await expect(aendern('anna', position, { p_menge: 800 })).rejects.toThrow('jemand anderes übernommen');
    await aendern('tom', position, { p_menge: 900 });
    await aendern('lena', position, { p_menge: 1000 });
    expect((await liste(event))[0]).toMatchObject({ menge: '1000', menge_neu: true });
  });

  it('Speichern ohne Änderung markiert nichts', async () => {
    const event = await bueffet('tom');
    const [position] = await liste(event);
    await aendern('tom', position);
    expect((await liste(event))[0]).toMatchObject({ manuell: false, geaendert_von: null });
  });

  it('Löschen bleibt beim Organisator und bei der Person, die ergänzt hat', async () => {
    const event = await bueffet('tom', 'anna');
    const [position] = await liste(event);
    await expect(d.rpc('tom', 'position_loeschen', { p_position: position.id })).rejects.toThrow('selbst ergänzt');
    await aendern('tom', { ...position, id: null }, { p_name: 'Eigenes' });
    const eigene = (await liste(event)).find((p) => p.name === 'Eigenes');
    await expect(d.rpc('anna', 'position_loeschen', { p_position: eigene.id })).rejects.toThrow('selbst ergänzt');
    await d.rpc('tom', 'position_loeschen', { p_position: eigene.id });
  });

  it('Fremde können nichts ändern', async () => {
    const event = await bueffet();
    await expect(aendern('jonas', (await liste(event))[0], { p_menge: 1 })).rejects.toThrow('nicht verfügbar');
  });
});

describe('Limit und Doppelbelegung', () => {
  it('eine Position hat höchstens eine verantwortliche Person', async () => {
    const event = await bueffet('tom', 'anna');
    const [position] = await liste(event);
    await nehmen('tom', position);
    await expect(nehmen('anna', position)).rejects.toThrow(`„${position.name}“ hat schon Tom übernommen`);
    await expect(d.rpc('lena', 'position_zuweisen', { p_position: position.id, p_person: PERSON.anna })).rejects.toThrow('hat schon Tom übernommen');
  });

  it('das Limit der Datenbank stimmt mit der Anzeige der App überein', async () => {
    const event = await bueffet('tom');
    const positionen = await liste(event);
    const max = limitBerechnen(positionen.length, 3);
    expect(max).toBeLessThan(positionen.length);
    for (const p of positionen.slice(0, max)) await nehmen('tom', p);
    await expect(nehmen('tom', positionen[max])).rejects.toThrow(`Du hast schon ${max} von ${max} ausgewählt`);
    await expect(d.rpc('lena', 'position_zuweisen', { p_position: positionen[max].id, p_person: PERSON.tom })).rejects.toThrow(`Tom hat schon ${max} von ${max}`);
    // Austragen macht wieder Platz
    await d.rpc('tom', 'position_austragen', { p_position: positionen[0].id });
    await nehmen('tom', positionen[max]);
  });

  it('ein festgelegtes Limit hat Vorrang, bestehende Zusagen bleiben', async () => {
    const event = await bueffet('tom');
    const [a, b, c] = await liste(event);
    await d.rpc('lena', 'limit_setzen', { p_event: event, p_limit: 2 });
    await nehmen('tom', a);
    await nehmen('tom', b);
    await d.rpc('lena', 'limit_setzen', { p_event: event, p_limit: 1 });
    expect((await liste(event)).filter((p) => p.verantwortlich === PERSON.tom).length).toBe(2);
    await expect(nehmen('tom', c)).rejects.toThrow('Du hast schon 2 von 1');
  });

  it('Eingeladene ohne Zusage und Fremde können nichts übernehmen', async () => {
    const event = await bueffet();
    await d.rpc('lena', 'personen_einladen', { p_event: event, p_personen: [PERSON.anna] });
    const [position] = await liste(event);
    await expect(nehmen('anna', position)).rejects.toThrow('nicht verfügbar');
    await expect(nehmen('jonas', position)).rejects.toThrow('nicht verfügbar');
    await expect(d.rpc('lena', 'position_zuweisen', { p_position: position.id, p_person: PERSON.anna })).rejects.toThrow('noch nicht dabei');
  });

  it('austragen und abhaken kann man nur eigene Positionen', async () => {
    const event = await bueffet('tom', 'anna');
    const [position] = await liste(event);
    await nehmen('tom', position);
    await expect(d.rpc('anna', 'position_austragen', { p_position: position.id })).rejects.toThrow('nur dich selbst');
    await expect(d.rpc('anna', 'position_besorgt', { p_position: position.id, p_besorgt: true })).rejects.toThrow('Abhaken kann nur');
    await d.rpc('tom', 'position_besorgt', { p_position: position.id, p_besorgt: true });
    await d.rpc('lena', 'position_austragen', { p_position: position.id });
    expect((await liste(event))[0]).toMatchObject({ verantwortlich: null, besorgt: false });
  });
});

describe('Neuberechnung der Mengen', () => {
  const finde = (positionen, schluessel) => positionen.find((p) => p.schluessel === schluessel);

  it('behält manuell geänderte, eigene und übernommene Positionen', async () => {
    const event = await freigegeben();
    const alt = await liste(event);
    const gouda = finde(alt, 'gouda-1');
    await d.rpc('lena', 'position_speichern', { p_event: event, p_position: gouda.id, p_name: 'Gouda alt', p_kategorie: 'zutaten', p_menge: 999, p_einheit: 'g', p_kennzeichen: '', p_allergene: [] });
    await d.rpc('lena', 'position_speichern', { p_event: event, p_position: null, p_name: 'Eigenes', p_kategorie: 'brot', p_menge: 1, p_einheit: 'Stück', p_kennzeichen: '', p_allergene: [] });
    await nehmen('tom', finde(alt, 'raclettekaese-1'));
    await nehmen('tom', finde(alt, 'tofu-1'));

    await speichern('lena', angaben({ gaeste: 13, ernaehrung: { vegetarisch: 0, vegan: 0, pesketarisch: 0 } }), event);
    const neu = await liste(event);
    expect(finde(neu, 'gouda-1')).toMatchObject({ name: 'Gouda alt', menge: '999' });
    expect(neu.some((p) => p.name === 'Eigenes')).toBe(true);
    expect(finde(neu, 'raclettekaese-1')).toMatchObject({ menge: '1800', menge_neu: true, verantwortlich: PERSON.tom });
    expect(finde(neu, 'tofu-1')).toBeTruthy(); // übernommen, bleibt trotz fehlender veganer Gäste
    expect(finde(neu, 'veganerkaese-1')).toBeUndefined();
  });

  it('gelöschte Vorschläge kommen nicht zurück', async () => {
    const event = await bueffet();
    const [position] = await liste(event);
    await d.rpc('lena', 'position_loeschen', { p_position: position.id });
    await speichern('lena', angaben({ essensart: 'bueffet', kategorien: ['hauptgericht', 'salat', 'brot'], gaeste: 14 }), event);
    expect(finde(await liste(event), position.schluessel)).toBeUndefined();
  });

  it('eine andere Essensart beginnt Liste und Freigabe von vorn', async () => {
    const event = await freigegeben();
    await nehmen('tom', (await liste(event))[0]);
    await speichern('lena', angaben({ essensart: 'grillen', kategorien: ['hauptgericht'] }), event);
    expect(await status(event)).toBe('entwurf');
    expect(await d.anzahl('lena', 'freigaben')).toBe(0);
    expect((await liste(event)).every((p) => p.kategorie === 'hauptgericht' && !p.verantwortlich)).toBe(true);
  });

  it('Hauptgericht ist bei Raclette nicht erlaubt', async () => {
    const event = await speichern('lena', angaben());
    await expect(d.rpc('lena', 'position_speichern', { p_event: event, p_position: null, p_name: 'Braten', p_kategorie: 'hauptgericht', p_menge: 1, p_einheit: 'Stück', p_kennzeichen: '', p_allergene: [] })).rejects.toThrow('Zutaten das Hauptgericht');
  });
});
