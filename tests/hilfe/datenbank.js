// Testdatenbank: echtes Postgres im Arbeitsspeicher, ohne Verbindung zu Supabase.
// Es laufen dieselben Migrationen wie im echten Projekt.
import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const ordner = new URL('../../supabase/migrations/', import.meta.url);

export const PERSON = Object.fromEntries(
  ['lena', 'tom', 'anna', 'mehmet', 'jonas'].map((name, i) => [name, `00000000-0000-0000-0000-00000000000${i + 1}`])
);

// Die eingerichtete Datenbank entsteht einmal; jeder Test bekommt eine frische Kopie
let vorlage;

async function vorlageErstellen() {
  const db = new PGlite();
  // Nachbildung dessen, was Supabase mitbringt. Die großzügigen Standardrechte sind Absicht:
  // Die Migration muss sie selbst zurücknehmen.
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    grant usage on schema public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
    create schema auth; grant usage on schema auth to anon, authenticated;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as
      $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
  `);
  for (const datei of readdirSync(ordner).sort()) await db.exec(readFileSync(new URL(datei, ordner), 'utf8'));
  for (const [name, id] of Object.entries(PERSON)) await db.query('insert into auth.users (id, email) values ($1, $2)', [id, `${name}@schmausigplanen.invalid`]);
  return db;
}

export async function datenbankStarten() {
  vorlage ??= vorlageErstellen();
  const db = await (await vorlage).clone();

  // Führt eine Abfrage so aus, wie die App es für diese Person tun würde
  async function als(name, sql, werte = []) {
    return db.transaction(async (t) => {
      await t.query("select set_config('request.jwt.claims', $1, true)", [name ? JSON.stringify({ sub: PERSON[name] }) : '']);
      await t.exec(`set local role ${name ? 'authenticated' : 'anon'}`);
      return (await t.query(sql, werte)).rows;
    });
  }
  // Ruft eine Funktion mit benannten Werten auf, z. B. rpc('tom', 'beitreten', { p_code: '…' })
  async function rpc(name, funktion, werte = {}) {
    const namen = Object.keys(werte);
    const zeilen = await als(name, `select public.${funktion}(${namen.map((n, i) => `${n} => $${i + 1}`).join(', ')}) as wert`, Object.values(werte));
    return zeilen[0]?.wert;
  }
  const anzahl = async (name, tabelle) => Number((await als(name, `select count(*) as n from public.${tabelle}`))[0].n);

  return { db, als, rpc, anzahl, beenden: () => db.close() };
}
