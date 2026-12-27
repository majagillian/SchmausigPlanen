// Anzeige von Mengen und Daten auf Deutsch
const zahl = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });

export function mengeText(menge, einheit) {
  if (einheit === 'g' && menge >= 1000) return `${zahl.format(menge / 1000)} kg`;
  return `${zahl.format(menge)} ${einheit}`;
}

// Datum aus 'JJJJ-MM-TT' ohne Zeitzonen-Verschiebung lesen
const alsDatum = (d) => new Date(`${d}T12:00:00`);
export const datumLang = (d) => new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(alsDatum(d));
export const datumTeile = (d) => ({
  tag: String(alsDatum(d).getDate()),
  monat: new Intl.DateTimeFormat('de-DE', { month: 'short' }).format(alsDatum(d)).replace('.', ''),
  wochentag: new Intl.DateTimeFormat('de-DE', { weekday: 'short' }).format(alsDatum(d)).replace('.', ''),
});

// Heutiges Datum als 'JJJJ-MM-TT' in Ortszeit
export function heute(plusTage = 0) {
  const d = new Date();
  d.setDate(d.getDate() + plusTage);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const plural = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
