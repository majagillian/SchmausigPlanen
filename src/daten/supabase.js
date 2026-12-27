// Ein gemeinsamer Zugang zu Supabase für die ganze App
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from './konfiguration.js';

export const eingerichtet = Boolean(SUPABASE_KEY);

export const supabase = eingerichtet
  ? createClient(SUPABASE_URL, SUPABASE_KEY, {
      // Anmeldung bleibt gespeichert. Links mit # gehören unserem Router, nicht Supabase.
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
  : null;
