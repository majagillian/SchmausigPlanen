-- Teilnehmer dürfen auch bestehende Positionen ändern (Name, Menge, Kategorie, Angaben):
-- * Raclette und Grillen: während der Freigabe
-- * Büffet: jederzeit, solange niemand anderes die Position übernommen hat
-- Löschen dürfen weiterhin nur der Organisator und wer die Position ergänzt hat.

-- Letzte Änderung merken, damit alle sehen, wer was geändert hat
alter table public.positionen
  add column geaendert_von uuid references public.profile (id) on delete set null,
  add column vorher_name text,
  add column vorher_menge numeric,
  add column vorher_einheit text;
create index on public.positionen (geaendert_von);

create function privat.darf_loeschen(e public.events, p public.positionen) returns boolean
language sql stable set search_path = '' as $$
  select e.organisator = auth.uid()
    -- Vorschläge der App haben niemanden in erstellt_von. „is not distinct from“ ergibt dann sicher false statt null.
    or (p.erstellt_von is not distinct from auth.uid() and (p.verantwortlich is null or p.verantwortlich = auth.uid()) and privat.darf_ergaenzen(e));
$$;
revoke execute on function privat.darf_loeschen(public.events, public.positionen) from public, anon, authenticated;

create or replace function privat.darf_bearbeiten(e public.events, p public.positionen) returns boolean
language sql stable set search_path = '' as $$
  select e.organisator = auth.uid()
    or ((p.verantwortlich is null or p.verantwortlich = auth.uid()) and privat.darf_ergaenzen(e));
$$;

create or replace function public.position_speichern(p_event uuid, p_position uuid, p_name text, p_kategorie text, p_menge numeric, p_einheit text, p_kennzeichen text, p_allergene text[])
returns void
language plpgsql security definer set search_path = '' as $$
declare
  e public.events := privat.event_sperren(p_event);
  p public.positionen;
  v_spaeter boolean := privat.braucht_freigabe(e.essensart) and e.status = 'verteilung';
begin
  if e.essensart = 'raclette' and p_kategorie = 'hauptgericht' then raise exception 'Bei Raclette sind die Zutaten das Hauptgericht. Wähle „Zutaten“.'; end if;
  if not privat.darf_ergaenzen(e) then
    if e.status = 'entwurf' then raise exception 'Die Liste ist noch im Entwurf. Du kannst sie ändern, sobald die Freigabe startet.'; end if;
    raise exception 'Die Liste ist freigegeben. Nur die organisierende Person kann sie noch ändern.';
  end if;
  if p_position is null then
    if (select count(*) from public.positionen where event_id = p_event) >= 200 then raise exception 'Die Liste ist voll. Lösche zuerst eine Position.'; end if;
    insert into public.positionen (event_id, name, kategorie, menge, einheit, kennzeichen, allergene, manuell, erstellt_von, spaeter_geaendert)
    values (p_event, btrim(p_name), p_kategorie, p_menge, p_einheit, p_kennzeichen, p_allergene, true, auth.uid(), v_spaeter);
  else
    select * into p from public.positionen where id = p_position and event_id = p_event;
    if p.id is null then raise exception 'Diese Position gibt es nicht mehr.'; end if;
    if not privat.darf_bearbeiten(e, p) then raise exception 'Diese Position hat schon jemand anderes übernommen. Bitte diese Person oder den Organisator, sie zu ändern.'; end if;
    -- Ohne echte Änderung nichts markieren
    if (p.name, p.kategorie, p.menge, p.einheit, p.kennzeichen, p.allergene) = (btrim(p_name), p_kategorie, p_menge, p_einheit, p_kennzeichen, p_allergene) then return; end if;
    update public.positionen set name = btrim(p_name), kategorie = p_kategorie, menge = p_menge, einheit = p_einheit, kennzeichen = p_kennzeichen,
      allergene = p_allergene, manuell = true, spaeter_geaendert = v_spaeter, menge_neu = coalesce(verantwortlich <> auth.uid(), false),
      -- Im Entwurf kennt noch niemand sonst die Liste, dort ist kein Hinweis nötig
      geaendert_von = case when e.status = 'entwurf' then null else auth.uid() end,
      vorher_name = p.name, vorher_menge = p.menge, vorher_einheit = p.einheit
    where id = p_position;
  end if;
end $$;

create or replace function public.position_loeschen(p_position uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.positionen := privat.position_holen(p_position); e public.events;
begin
  select * into e from public.events where id = p.event_id;
  if not privat.darf_loeschen(e, p) then raise exception 'Löschen kannst du nur Positionen, die du selbst ergänzt hast und die niemand anderes übernommen hat.'; end if;
  if p.schluessel is not null then
    update public.events set geloeschte_vorschlaege = array_append(geloeschte_vorschlaege, p.schluessel) where id = p.event_id;
  end if;
  delete from public.positionen where id = p_position;
end $$;
