// Erste Tests für Mengen und Limit; weitere folgen in Phase 5
import { describe, expect, it } from 'vitest';
import { aufteilen, vorschlaege } from '../src/logik/mengen.js';
import { limitBerechnen, limitFuer } from '../src/logik/limit.js';
import { RICHTWERTE, kategorienFuer } from '../src/logik/richtwerte.js';

const event = (mehr = {}) => ({
  id: 'x', essensart: 'raclette', gaeste: 10, unterstuetzer: 5, kategorien: ['zutaten', 'ausstattung'],
  ernaehrung: { vegetarisch: 0, vegan: 1, pesketarisch: 0 }, geloescht: [], limitManuell: null, ...mehr,
});
const finde = (liste, schluessel) => liste.find((p) => p.schluessel === schluessel);

describe('Mengen', () => {
  it('schlägt bei Raclette immer Raclettekäse und Gouda vor', () => {
    const liste = vorschlaege(event());
    expect(finde(liste, 'raclettekaese-1').menge).toBe(1200);
    expect(finde(liste, 'gouda-1').menge).toBe(600);
  });
  it('rechnet Fleisch nur für Gäste, die Fleisch essen', () => {
    const liste = vorschlaege(event({ ernaehrung: { vegetarisch: 2, vegan: 1, pesketarisch: 1 } }));
    expect(finde(liste, 'fleisch-1').menge).toBe(900);
  });
  it('schlägt ein Raclettegerät je 8 Gäste vor', () => {
    expect(vorschlaege(event({ gaeste: 8 })).filter((p) => p.schluessel.startsWith('geraet')).length).toBe(1);
    expect(vorschlaege(event({ gaeste: 9 })).filter((p) => p.schluessel.startsWith('geraet')).length).toBe(2);
  });
  it('teilt große Mengen auf', () => expect(aufteilen(4500, 2000, 100)).toEqual([1500, 1500, 1500]));
  it('kennt Hauptgericht nur bei Grillen und Büffet', () => {
    const hat = (art) => kategorienFuer(art).some((k) => k.id === 'hauptgericht');
    expect([hat('raclette'), hat('grillen'), hat('bueffet')]).toEqual([false, true, true]);
  });
  it('vergibt jeden Schlüssel nur einmal', () => {
    for (const liste of Object.values(RICHTWERTE)) expect(new Set(liste.map((r) => r.schluessel)).size).toBe(liste.length);
  });
});

describe('Limit', () => {
  it('rundet auf: 14 Positionen, 5 Personen → 3', () => expect(limitBerechnen(14, 5)).toBe(3));
  it('ist bei leerer Liste 0', () => expect(limitBerechnen(0, 5)).toBe(0));
  it('bevorzugt das Limit des Organisators', () => expect(limitFuer(event({ limitManuell: 6 }), 14)).toBe(6));
});
