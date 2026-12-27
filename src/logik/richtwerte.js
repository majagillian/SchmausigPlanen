// RICHTWERTE – hier kannst du alle Mengen pro Person ändern.
//
// So liest du einen Eintrag:
//   schluessel    eindeutiger Kurzname (nicht doppelt vergeben)
//   name          so heißt die Position in der Liste
//   kategorie     siehe KATEGORIEN unten
//   proPerson     Menge pro passendem Gast
//   einheit       'g', 'l' oder 'Stück'
//   fuer          für wen gerechnet wird, siehe gruppen() in mengen.js:
//                 alle | ohneVegan | fleisch | fisch | vegetarisch | vegan
//   schritt       auf diesen Schritt wird aufgerundet
//   maxProPosition  größere Mengen werden auf mehrere Positionen verteilt
//   kennzeichen   'vegan' | 'vegetarisch' | 'fleisch' | 'fisch' | ''
//   allergene     typische Allergene (ersetzt nicht den Blick aufs Etikett!)
//   hinweis       optionaler Zusatztext
//
// Quellen: Raclettekäse ca. 200 g, Kartoffeln 150–200 g und Fleisch 120–150 g
// pro Person stammen aus Ratgeber-Artikeln (Stuttgarter Zeitung, heidelberg24.de,
// lecker.de). Alle anderen Werte sind Schätzungen und sollten geprüft werden.

export const KATEGORIEN = [
  { id: 'hauptgericht', name: 'Hauptgericht' },
  { id: 'zutaten', name: 'Zutaten' },
  { id: 'salat', name: 'Salat' },
  { id: 'brot', name: 'Brot' },
  { id: 'dips', name: 'Dips und Soßen' },
  { id: 'snacks', name: 'Snacks' },
  { id: 'nachtisch', name: 'Nachtisch' },
  { id: 'alkoholfrei', name: 'Alkoholfreie Getränke' },
  { id: 'alkohol', name: 'Alkoholische Getränke' },
  { id: 'ausstattung', name: 'Ausstattung' },
];

export const ESSENSARTEN = [
  { id: 'raclette', name: 'Raclette', freigabeNoetig: true },
  { id: 'grillen', name: 'Grillen', freigabeNoetig: true },
  { id: 'bueffet', name: 'Büffet', freigabeNoetig: false },
];

// Käse beim Raclette: zwei Drittel Raclettekäse, ein Drittel Gouda
const KAESE_PRO_PERSON = 200;

// Diese Positionen gelten für jede Essensart
const GEMEINSAM = [
  { schluessel: 'wasser', name: 'Mineralwasser', kategorie: 'alkoholfrei', proPerson: 1, einheit: 'l', fuer: 'alle', schritt: 1, maxProPosition: 12, kennzeichen: 'vegan', allergene: [] },
  { schluessel: 'softdrinks', name: 'Saft und Softdrinks', kategorie: 'alkoholfrei', proPerson: 0.7, einheit: 'l', fuer: 'alle', schritt: 1, maxProPosition: 9, kennzeichen: 'vegan', allergene: [] },
  { schluessel: 'bier', name: 'Bier', kategorie: 'alkohol', proPerson: 0.8, einheit: 'l', fuer: 'alle', schritt: 1, maxProPosition: 10, kennzeichen: 'vegan', allergene: ['Gluten'] },
  { schluessel: 'wein', name: 'Wein', kategorie: 'alkohol', proPerson: 0.25, einheit: 'l', fuer: 'alle', schritt: 0.75, maxProPosition: 4.5, kennzeichen: '', allergene: ['Sulfite'], hinweis: 'Nicht jeder Wein ist vegan.' },
  { schluessel: 'chips', name: 'Chips und Salzgebäck', kategorie: 'snacks', proPerson: 50, einheit: 'g', fuer: 'alle', schritt: 100, maxProPosition: 1000, kennzeichen: 'vegetarisch', allergene: ['Gluten'] },
  { schluessel: 'obstsalat', name: 'Obstsalat', kategorie: 'nachtisch', proPerson: 120, einheit: 'g', fuer: 'alle', schritt: 100, maxProPosition: 2500, kennzeichen: 'vegan', allergene: [] },
  { schluessel: 'mousse', name: 'Schokoladencreme', kategorie: 'nachtisch', proPerson: 80, einheit: 'g', fuer: 'ohneVegan', schritt: 100, maxProPosition: 2000, kennzeichen: 'vegetarisch', allergene: ['Milch', 'Ei'] },
];

export const RICHTWERTE = {
  raclette: [
    // Raclettekäse UND Gouda stehen immer beide auf der Liste
    { schluessel: 'raclettekaese', name: 'Raclettekäse', kategorie: 'zutaten', proPerson: (KAESE_PRO_PERSON * 2) / 3, einheit: 'g', fuer: 'ohneVegan', schritt: 100, maxProPosition: 2000, kennzeichen: '', allergene: ['Milch'], hinweis: 'Vegetarisch? Bitte Lab prüfen.' },
    { schluessel: 'gouda', name: 'Mittelalter Gouda', kategorie: 'zutaten', proPerson: KAESE_PRO_PERSON / 3, einheit: 'g', fuer: 'ohneVegan', schritt: 100, maxProPosition: 2000, kennzeichen: '', allergene: ['Milch'], hinweis: 'Vegetarisch? Bitte Lab prüfen.' },
    { schluessel: 'veganerkaese', name: 'Veganer Käse', kategorie: 'zutaten', proPerson: KAESE_PRO_PERSON, einheit: 'g', fuer: 'vegan', schritt: 100, maxProPosition: 2000, kennzeichen: 'vegan', allergene: [] },
    { schluessel: 'kartoffeln', name: 'Kartoffeln', kategorie: 'zutaten', proPerson: 200, einheit: 'g', fuer: 'alle', schritt: 500, maxProPosition: 4000, kennzeichen: 'vegan', allergene: [] },
    { schluessel: 'fleisch', name: 'Fleisch (z. B. Hähnchen, Rind)', kategorie: 'zutaten', proPerson: 150, einheit: 'g', fuer: 'fleisch', schritt: 100, maxProPosition: 2000, kennzeichen: 'fleisch', allergene: [] },
    { schluessel: 'garnelen', name: 'Garnelen oder Lachs', kategorie: 'zutaten', proPerson: 150, einheit: 'g', fuer: 'fisch', schritt: 100, maxProPosition: 2000, kennzeichen: 'fisch', allergene: ['Fisch', 'Krebstiere'] },
    { schluessel: 'tofu', name: 'Räuchertofu', kategorie: 'zutaten', proPerson: 150, einheit: 'g', fuer: 'vegan', schritt: 100, maxProPosition: 2000, kennzeichen: 'vegan', allergene: ['Soja'] },
    { schluessel: 'gemuese', name: 'Gemüse (Paprika, Pilze, Zucchini)', kategorie: 'zutaten', proPerson: 200, einheit: 'g', fuer: 'alle', schritt: 100, maxProPosition: 2000, kennzeichen: 'vegan', allergene: [] },
    { schluessel: 'eingelegtes', name: 'Gewürzgurken und Silberzwiebeln', kategorie: 'zutaten', proPerson: 50, einheit: 'g', fuer: 'alle', schritt: 100, maxProPosition: 2000, kennzeichen: 'vegan', allergene: ['Senf'] },
    { schluessel: 'salat', name: 'Grüner Salat', kategorie: 'salat', proPerson: 80, einheit: 'g', fuer: 'alle', schritt: 100, maxProPosition: 1500, kennzeichen: 'vegan', allergene: [] },
    { schluessel: 'baguette', name: 'Baguette', kategorie: 'brot', proPerson: 100, einheit: 'g', fuer: 'alle', schritt: 250, maxProPosition: 2000, kennzeichen: 'vegan', allergene: ['Gluten'] },
    { schluessel: 'dips', name: 'Dips (z. B. Kräuterquark, Salsa)', kategorie: 'dips', proPerson: 60, einheit: 'g', fuer: 'alle', schritt: 100, maxProPosition: 1500, kennzeichen: 'vegetarisch', allergene: ['Milch'] },
    { schluessel: 'geraet', name: 'Raclettegerät mit 8 Pfännchen', kategorie: 'ausstattung', proPerson: 1 / 8, einheit: 'Stück', fuer: 'alle', schritt: 1, maxProPosition: 1, kennzeichen: '', allergene: [] },
    ...GEMEINSAM,
  ],
  grillen: [
    { schluessel: 'grillfleisch', name: 'Grillfleisch und Würstchen', kategorie: 'hauptgericht', proPerson: 250, einheit: 'g', fuer: 'fleisch', schritt: 100, maxProPosition: 2000, kennzeichen: 'fleisch', allergene: ['Senf'] },
    { schluessel: 'grillfisch', name: 'Fisch zum Grillen', kategorie: 'hauptgericht', proPerson: 200, einheit: 'g', fuer: 'fisch', schritt: 100, maxProPosition: 2000, kennzeichen: 'fisch', allergene: ['Fisch'] },
    { schluessel: 'grillkaese', name: 'Grillkäse', kategorie: 'hauptgericht', proPerson: 200, einheit: 'g', fuer: 'vegetarisch', schritt: 100, maxProPosition: 2000, kennzeichen: 'vegetarisch', allergene: ['Milch'], hinweis: 'Bitte Lab prüfen.' },
    { schluessel: 'veganewurst', name: 'Vegane Würstchen', kategorie: 'hauptgericht', proPerson: 200, einheit: 'g', fuer: 'vegan', schritt: 100, maxProPosition: 2000, kennzeichen: 'vegan', allergene: ['Soja', 'Gluten'] },
    { schluessel: 'grillgemuese', name: 'Grillgemüse', kategorie: 'zutaten', proPerson: 150, einheit: 'g', fuer: 'alle', schritt: 100, maxProPosition: 2000, kennzeichen: 'vegan', allergene: [] },
    { schluessel: 'kartoffelsalat', name: 'Kartoffelsalat', kategorie: 'salat', proPerson: 150, einheit: 'g', fuer: 'alle', schritt: 500, maxProPosition: 2500, kennzeichen: 'vegetarisch', allergene: ['Ei', 'Senf'] },
    { schluessel: 'salat', name: 'Grüner Salat', kategorie: 'salat', proPerson: 80, einheit: 'g', fuer: 'alle', schritt: 100, maxProPosition: 1500, kennzeichen: 'vegan', allergene: [] },
    { schluessel: 'fladenbrot', name: 'Fladenbrot und Brötchen', kategorie: 'brot', proPerson: 100, einheit: 'g', fuer: 'alle', schritt: 250, maxProPosition: 2000, kennzeichen: 'vegan', allergene: ['Gluten', 'Sesam'] },
    { schluessel: 'grillsossen', name: 'Ketchup, Senf und Grillsoßen', kategorie: 'dips', proPerson: 60, einheit: 'g', fuer: 'alle', schritt: 100, maxProPosition: 1500, kennzeichen: 'vegetarisch', allergene: ['Senf', 'Ei'] },
    { schluessel: 'grill', name: 'Grill', kategorie: 'ausstattung', proPerson: 1 / 12, einheit: 'Stück', fuer: 'alle', schritt: 1, maxProPosition: 1, kennzeichen: '', allergene: [] },
    { schluessel: 'kohle', name: 'Grillkohle', kategorie: 'ausstattung', proPerson: 300, einheit: 'g', fuer: 'alle', schritt: 1000, maxProPosition: 5000, kennzeichen: '', allergene: [] },
    ...GEMEINSAM,
  ],
  bueffet: [
    { schluessel: 'fleischgericht', name: 'Fleischgericht (z. B. Frikadellen)', kategorie: 'hauptgericht', proPerson: 200, einheit: 'g', fuer: 'fleisch', schritt: 100, maxProPosition: 2000, kennzeichen: 'fleisch', allergene: ['Gluten', 'Ei'] },
    { schluessel: 'fischgericht', name: 'Fischgericht', kategorie: 'hauptgericht', proPerson: 200, einheit: 'g', fuer: 'fisch', schritt: 100, maxProPosition: 2000, kennzeichen: 'fisch', allergene: ['Fisch'] },
    { schluessel: 'auflauf', name: 'Nudelauflauf mit Gemüse', kategorie: 'hauptgericht', proPerson: 150, einheit: 'g', fuer: 'ohneVegan', schritt: 100, maxProPosition: 2000, kennzeichen: 'vegetarisch', allergene: ['Gluten', 'Milch', 'Ei'] },
    { schluessel: 'curry', name: 'Veganes Gemüsecurry', kategorie: 'hauptgericht', proPerson: 350, einheit: 'g', fuer: 'vegan', schritt: 100, maxProPosition: 2500, kennzeichen: 'vegan', allergene: [] },
    { schluessel: 'kaeseplatte', name: 'Käseplatte', kategorie: 'zutaten', proPerson: 60, einheit: 'g', fuer: 'ohneVegan', schritt: 100, maxProPosition: 1500, kennzeichen: '', allergene: ['Milch'], hinweis: 'Vegetarisch? Bitte Lab prüfen.' },
    { schluessel: 'rohkost', name: 'Gemüsesticks', kategorie: 'zutaten', proPerson: 80, einheit: 'g', fuer: 'alle', schritt: 100, maxProPosition: 2000, kennzeichen: 'vegan', allergene: [] },
    { schluessel: 'nudelsalat', name: 'Nudelsalat', kategorie: 'salat', proPerson: 130, einheit: 'g', fuer: 'alle', schritt: 500, maxProPosition: 2500, kennzeichen: 'vegetarisch', allergene: ['Gluten', 'Ei'] },
    { schluessel: 'salat', name: 'Grüner Salat', kategorie: 'salat', proPerson: 80, einheit: 'g', fuer: 'alle', schritt: 100, maxProPosition: 1500, kennzeichen: 'vegan', allergene: [] },
    { schluessel: 'brotkorb', name: 'Brotkorb', kategorie: 'brot', proPerson: 100, einheit: 'g', fuer: 'alle', schritt: 250, maxProPosition: 2000, kennzeichen: 'vegan', allergene: ['Gluten'] },
    { schluessel: 'hummus', name: 'Hummus und Kräuterdip', kategorie: 'dips', proPerson: 60, einheit: 'g', fuer: 'alle', schritt: 100, maxProPosition: 1500, kennzeichen: 'vegetarisch', allergene: ['Sesam', 'Milch'] },
    { schluessel: 'geschirr', name: 'Teller und Besteck (Sets)', kategorie: 'ausstattung', proPerson: 1, einheit: 'Stück', fuer: 'alle', schritt: 1, maxProPosition: 20, kennzeichen: '', allergene: [] },
    ...GEMEINSAM,
  ],
};

export const ERNAEHRUNGSWEISEN = [
  { id: 'alles', name: 'Ich esse alles' },
  { id: 'vegetarisch', name: 'Vegetarisch' },
  { id: 'vegan', name: 'Vegan' },
  { id: 'pesketarisch', name: 'Pesketarisch' },
];

export const ALLERGIEN = ['Milch', 'Gluten', 'Ei', 'Nüsse', 'Erdnüsse', 'Soja', 'Fisch', 'Krebstiere', 'Sesam', 'Senf', 'Sellerie', 'Sulfite'];

// Hauptgericht gibt es nur bei Büffet und Grillen; bei Raclette sind die Zutaten das Hauptgericht
export function kategorienFuer(essensart) {
  return KATEGORIEN.filter((k) => !(essensart === 'raclette' && k.id === 'hauptgericht')).map((k) =>
    essensart === 'raclette' && k.id === 'zutaten' ? { ...k, name: 'Zutaten (Hauptgericht)' } : k
  );
}

export const kategorieName = (id) => KATEGORIEN.find((k) => k.id === id)?.name ?? id;
export const essensartName = (id) => ESSENSARTEN.find((e) => e.id === id)?.name ?? id;
export const brauchtFreigabe = (id) => ESSENSARTEN.find((e) => e.id === id)?.freigabeNoetig ?? false;
export const ernaehrungName = (id) => ERNAEHRUNGSWEISEN.find((e) => e.id === id)?.name ?? id;
