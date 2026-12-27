// Teilen-Menü des Handys öffnen; sonst Text in die Zwischenablage kopieren
import { melden } from '../daten/speicher.svelte.js';

export const einladungsLink = (event) => `${location.href.split('#')[0]}#/beitreten/${event.einladung}`;

export async function teilen(text, event) {
  const url = einladungsLink(event);
  if (navigator.share) {
    try {
      return await navigator.share({ title: event.titel, text, url });
    } catch (e) {
      if (e.name === 'AbortError') return; // Nutzer hat abgebrochen
    }
  }
  await kopieren(`${text}\n${url}`);
}

export async function kopieren(text) {
  try {
    await navigator.clipboard.writeText(text);
    melden('Kopiert. Füge den Text jetzt in deine Nachricht ein.');
  } catch {
    melden('Kopieren hat nicht geklappt. Markiere den Link und kopiere ihn von Hand.', 'fehler');
  }
}
