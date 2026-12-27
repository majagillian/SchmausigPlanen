// BEISPIELDATEN für den Prototyp – entfallen in Phase 4
import { vorschlaege, leerePosition } from '../logik/mengen.js';
import { heute } from '../logik/format.js';

export function beispieldaten() {
  const personen = [
    { id: 'lena', name: 'Lena', email: 'lena@example.org', ernaehrung: 'vegetarisch', allergien: [], einwilligung: true, passwortGeaendert: true },
    { id: 'tom', name: 'Tom', email: 'tom@example.org', ernaehrung: 'alles', allergien: ['Nüsse'], einwilligung: true, passwortGeaendert: true },
    { id: 'anna', name: 'Anna', email: 'anna@example.org', ernaehrung: 'vegan', allergien: [], einwilligung: true, passwortGeaendert: true },
    { id: 'mehmet', name: 'Mehmet', email: 'mehmet@example.org', ernaehrung: 'alles', allergien: ['Milch'], einwilligung: true, passwortGeaendert: true },
    { id: 'sofia', name: 'Sofia', email: 'sofia@example.org', ernaehrung: 'pesketarisch', allergien: [], einwilligung: true, passwortGeaendert: true },
    { id: 'jonas', name: 'Jonas', email: 'jonas@example.org', ernaehrung: 'alles', allergien: [], einwilligung: false, passwortGeaendert: false },
  ];

  const events = [
    {
      id: 'e1', titel: 'Raclette mit Freunden', datum: heute(4), uhrzeit: '19:00', ort: 'Bei Lena, Gartenstraße 8', essensart: 'raclette',
      gaeste: 10, unterstuetzer: 5, ernaehrung: { vegetarisch: 1, vegan: 1, pesketarisch: 1 }, allergien: [{ name: 'Nüsse', anzahl: 1 }],
      kategorien: ['zutaten', 'salat', 'brot', 'dips', 'nachtisch', 'alkoholfrei', 'alkohol', 'ausstattung'],
      organisator: 'lena', status: 'freigabe', limitManuell: null, einladung: 'k7Qm2xVt9R', geloescht: [],
    },
    {
      id: 'e2', titel: 'Geburtstagsbüffet', datum: heute(20), uhrzeit: '16:00', ort: 'Gemeindehaus, Raum 2', essensart: 'bueffet',
      gaeste: 16, unterstuetzer: 6, ernaehrung: { vegetarisch: 3, vegan: 1, pesketarisch: 1 }, allergien: [{ name: 'Milch', anzahl: 1 }, { name: 'Nüsse', anzahl: 1 }],
      kategorien: ['hauptgericht', 'zutaten', 'salat', 'brot', 'dips', 'nachtisch', 'alkoholfrei', 'ausstattung'],
      organisator: 'tom', status: 'verteilung', limitManuell: null, einladung: 'Zp4hW8sLcN', geloescht: [],
    },
    {
      id: 'e3', titel: 'Angrillen im Park', datum: heute(83), uhrzeit: '14:00', ort: 'Stadtpark, Grillplatz 3', essensart: 'grillen',
      gaeste: 12, unterstuetzer: 4, ernaehrung: { vegetarisch: 2, vegan: 1, pesketarisch: 0 }, allergien: [],
      kategorien: ['hauptgericht', 'zutaten', 'salat', 'brot', 'dips', 'alkoholfrei', 'ausstattung'],
      organisator: 'lena', status: 'entwurf', limitManuell: null, einladung: 'Bt6nY3jKfD', geloescht: [],
    },
    {
      id: 'e4', titel: 'Neujahrsbrunch', datum: heute(7), uhrzeit: '11:00', ort: 'Bei Sofia, Lindenweg 21', essensart: 'bueffet',
      gaeste: 8, unterstuetzer: 4, ernaehrung: { vegetarisch: 1, vegan: 0, pesketarisch: 1 }, allergien: [],
      kategorien: ['hauptgericht', 'zutaten', 'brot', 'alkoholfrei'],
      organisator: 'sofia', status: 'verteilung', limitManuell: null, einladung: 'Hx5vC1gPwE', geloescht: [],
    },
    {
      id: 'e5', titel: 'Herbstgrillen', datum: heute(-80), uhrzeit: '15:00', ort: 'Bei Mehmet im Garten', essensart: 'grillen',
      gaeste: 9, unterstuetzer: 4, ernaehrung: { vegetarisch: 1, vegan: 1, pesketarisch: 0 }, allergien: [],
      kategorien: ['hauptgericht', 'salat', 'brot'],
      organisator: 'mehmet', status: 'verteilung', limitManuell: null, einladung: 'Mr9dT4uXaS', geloescht: [],
    },
  ];

  // Status: 'dabei' = bestätigt, 'eingeladen' = Antwort steht noch aus
  const mitglieder = [
    ...['lena', 'tom', 'anna', 'mehmet', 'sofia'].map((p) => ({ eventId: 'e1', personId: p, status: 'dabei' })),
    ...['tom', 'lena', 'anna', 'mehmet', 'sofia'].map((p) => ({ eventId: 'e2', personId: p, status: 'dabei' })),
    { eventId: 'e2', personId: 'jonas', status: 'eingeladen' },
    { eventId: 'e3', personId: 'lena', status: 'dabei' },
    { eventId: 'e3', personId: 'tom', status: 'dabei' },
    { eventId: 'e3', personId: 'anna', status: 'eingeladen' },
    { eventId: 'e4', personId: 'sofia', status: 'dabei' },
    { eventId: 'e4', personId: 'lena', status: 'eingeladen' },
    ...['mehmet', 'lena', 'tom', 'anna'].map((p) => ({ eventId: 'e5', personId: p, status: 'dabei' })),
  ];

  const positionen = events.flatMap((e) =>
    vorschlaege(e).map((v) => ({ ...leerePosition(e.id), ...v, id: `${e.id}-${v.schluessel}` }))
  );

  // Einige Besorgungen sind schon verteilt
  const vergeben = {
    'e2-auflauf-1': 'lena', 'e2-salat-1': 'lena', 'e2-fleischgericht-1': 'tom', 'e2-curry-1': 'anna', 'e2-hummus-1': 'anna',
    'e2-wasser-1': 'mehmet', 'e2-brotkorb-1': 'sofia',
  };
  for (const p of positionen) if (vergeben[p.id]) p.verantwortlich = vergeben[p.id];
  positionen.find((p) => p.id === 'e2-hummus-1').besorgt = true;
  positionen.filter((p) => p.eventId === 'e5').forEach((p, i) => {
    p.verantwortlich = ['mehmet', 'lena', 'tom', 'anna'][i % 4];
    p.besorgt = true;
  });

  return {
    personen, events, mitglieder, positionen,
    freigaben: [{ eventId: 'e1', personId: 'lena' }, { eventId: 'e1', personId: 'anna' }],
    erinnerungen: [],
  };
}
