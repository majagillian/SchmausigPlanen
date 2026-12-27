// Übersetzt zwischen Benutzername und der Adresse, unter der das Konto in Supabase liegt
import { BENUTZER_ENDUNG } from '../daten/konfiguration.js';

// Wer eine vollständige E-Mail-Adresse eingibt, meldet sich mit dieser an
export function alsAdresse(eingabe) {
  const name = eingabe.trim().toLowerCase();
  return name.includes('@') ? name : name + BENUTZER_ENDUNG;
}

export const alsBenutzername = (adresse) => (adresse.endsWith(BENUTZER_ENDUNG) ? adresse.slice(0, -BENUTZER_ENDUNG.length) : adresse);
