// Verbindung zu Supabase.
// Hier gehört NUR der "publishable key" hinein (beginnt mit sb_publishable_).
// Er darf öffentlich sein, denn die Datenbank schützt alle Daten selbst.
// Niemals den "secret key" (sb_secret_) oder "service_role" eintragen!
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://xfkmtdrgglccnqolaytw.supabase.co';
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_AjMGMfte0-uyH4V_qUDK8A_DiVcUy8k';

// Supabase verlangt E-Mail-Adressen. Aus dem Benutzernamen „lena“ macht die App deshalb
// lena@schmausigplanen.invalid. Unter genau dieser Adresse legst du das Konto an.
export const BENUTZER_ENDUNG = '@schmausigplanen.invalid';
