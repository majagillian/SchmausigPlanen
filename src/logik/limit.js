// Faire Verteilung: Positionen ÷ Unterstützer:innen, aufgerundet
export function limitBerechnen(anzahlPositionen, anzahlUnterstuetzer) {
  if (anzahlPositionen <= 0) return 0;
  return Math.ceil(anzahlPositionen / Math.max(1, anzahlUnterstuetzer));
}

// Ein vom Organisator festgelegtes Limit hat Vorrang
export function limitFuer(event, anzahlPositionen) {
  return event.limitManuell ?? limitBerechnen(anzahlPositionen, event.unterstuetzer);
}
