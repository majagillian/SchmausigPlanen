// Mengenberechnung: Richtwert pro Person × passende Gäste, aufgerundet
import { RICHTWERTE, kategorienFuer } from './richtwerte.js';

// Wie viele Gäste gehören zu welcher Gruppe?
export function gruppen(event) {
  const { vegetarisch, vegan, pesketarisch } = event.ernaehrung;
  const n = event.gaeste;
  return {
    alle: n,
    ohneVegan: Math.max(0, n - vegan),
    fleisch: Math.max(0, n - vegetarisch - vegan - pesketarisch),
    fisch: pesketarisch,
    vegetarisch,
    vegan,
  };
}

// Rundet auf den nächsten Schritt auf (kleine Toleranz gegen Rechenfehler bei Kommazahlen)
export function aufrunden(menge, schritt) {
  return Number((Math.ceil(menge / schritt - 1e-9) * schritt).toFixed(3));
}

// Teilt große Mengen in tragbare Portionen auf, z. B. 4500 g bei maximal 2000 g → 3 × 1500 g
export function aufteilen(menge, maxProPosition, schritt) {
  const teile = Math.max(1, Math.ceil(menge / maxProPosition - 1e-9));
  return Array.from({ length: teile }, () => aufrunden(menge / teile, schritt));
}

// Erstellt alle Vorschläge für ein Event
export function vorschlaege(event) {
  const anzahl = gruppen(event);
  const erlaubt = new Set(kategorienFuer(event.essensart).map((k) => k.id));
  return RICHTWERTE[event.essensart]
    .filter((r) => erlaubt.has(r.kategorie) && event.kategorien.includes(r.kategorie) && anzahl[r.fuer] > 0)
    .flatMap((r) => {
      const gesamt = aufrunden(r.proPerson * anzahl[r.fuer], r.schritt);
      const teile = aufteilen(gesamt, r.maxProPosition, r.schritt);
      return teile.map((menge, i) => ({
        schluessel: `${r.schluessel}-${i + 1}`,
        name: teile.length > 1 ? `${r.name}, ${i + 1} von ${teile.length}` : r.name,
        kategorie: r.kategorie,
        menge,
        einheit: r.einheit,
        kennzeichen: r.kennzeichen,
        allergene: [...r.allergene],
        hinweis: r.hinweis ?? '',
      }));
    });
}

// Gleicht vorhandene Positionen mit neuen Vorschlägen ab:
// - selbst ergänzte und manuell geänderte Positionen bleiben unverändert
// - übernommene Positionen werden nie gelöscht, eine neue Menge wird markiert
// - vom Organisator gelöschte Vorschläge kommen nicht zurück
export function neuBerechnen(event, positionen, neueId) {
  const neu = vorschlaege(event).filter((v) => !(event.geloescht ?? []).includes(v.schluessel));
  const alt = new Map(positionen.filter((p) => p.schluessel).map((p) => [p.schluessel, p]));
  const ergebnis = neu.map((v) => {
    const p = alt.get(v.schluessel);
    alt.delete(v.schluessel);
    if (!p) return { ...leerePosition(event.id), ...v, id: neueId() };
    if (p.manuell) return p;
    const mengeNeu = p.mengeNeu || (Boolean(p.verantwortlich) && p.menge !== v.menge);
    return { ...p, ...v, mengeNeu };
  });
  const uebrig = [...alt.values()].filter((p) => p.manuell || p.verantwortlich);
  return [...ergebnis, ...uebrig, ...positionen.filter((p) => !p.schluessel)];
}

export const leerePosition = (eventId) => ({
  id: '', eventId, schluessel: null, name: '', kategorie: 'zutaten', menge: 1, einheit: 'Stück',
  kennzeichen: '', allergene: [], hinweis: '', manuell: false, erstelltVon: null,
  verantwortlich: null, besorgt: false, mengeNeu: false, spaeterGeaendert: false,
});
