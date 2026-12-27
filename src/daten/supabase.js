// Ein gemeinsamer Zugang zu Supabase für die ganze App.
// Statt des kompletten Pakets supabase-js laden wir nur die zwei Teile, die wir brauchen:
// Anmeldung und Datenbank. Das macht den Programmcode gut ein Viertel kleiner.
import { AuthClient } from '@supabase/auth-js';
import { PostgrestClient } from '@supabase/postgrest-js';
import { SUPABASE_KEY, SUPABASE_URL } from './konfiguration.js';

export const eingerichtet = Boolean(SUPABASE_KEY);

function verbinden() {
  const auth = new AuthClient({
    url: `${SUPABASE_URL}/auth/v1`,
    headers: { apikey: SUPABASE_KEY },
    // Eigener Name im Speicher des Browsers, damit sich Apps unter derselben Adresse nicht stören
    storageKey: `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`,
    // Anmeldung bleibt gespeichert. Links mit # gehören unserem Router, nicht Supabase.
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  });

  // Jede Anfrage an die Datenbank bekommt die gültige Anmeldung mit
  const mitAnmeldung = async (adresse, optionen = {}) => {
    const { data } = await auth.getSession();
    const headers = new Headers(optionen.headers);
    headers.set('apikey', SUPABASE_KEY);
    if (data.session) headers.set('Authorization', `Bearer ${data.session.access_token}`);
    return fetch(adresse, { ...optionen, headers });
  };
  const daten = new PostgrestClient(`${SUPABASE_URL}/rest/v1`, { fetch: mitAnmeldung });

  return { auth, from: (tabelle) => daten.from(tabelle), rpc: (name, werte) => daten.rpc(name, werte) };
}

export const supabase = eingerichtet ? verbinden() : null;
