-- SchmausigPlanen: Tabellen, Zugriffsregeln und Funktionen
--
-- Grundidee: Die App darf Tabellen nur LESEN (geregelt durch Row Level Security).
-- Alle Änderungen laufen über Funktionen. So prüft immer die Datenbank die Regeln
-- (Limit, Doppelbelegung, Freigabe), nicht nur die Oberfläche.

-- Hilfsfunktionen liegen in einem eigenen Schema, das über die API nicht erreichbar ist
create schema privat;
grant usage on schema privat to authenticated;

-- ============================================================
-- TABELLEN
-- ============================================================

-- Öffentlicher Teil des Kontos: nur der Name
create table public.profile (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  passwort_geaendert boolean not null default false
);

-- Sensible Angaben, bewusst getrennt vom Namen. Löschen = Zeile entfernen.
create table public.ernaehrungsprofile (
  person_id uuid primary key references public.profile (id) on delete cascade,
  ernaehrung text not null check (ernaehrung in ('alles', 'vegetarisch', 'vegan', 'pesketarisch')),
  allergien text[] not null default '{}' check (cardinality(allergien) <= 30),
  eingewilligt_am timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  organisator uuid not null references public.profile (id) on delete cascade,
  titel text not null check (char_length(btrim(titel)) between 1 and 100),
  datum date not null,
  uhrzeit time not null,
  ort text not null check (char_length(btrim(ort)) between 1 and 200),
  essensart text not null check (essensart in ('raclette', 'grillen', 'bueffet')),
  gaeste int not null check (gaeste between 1 and 200),
  unterstuetzer int not null check (unterstuetzer between 1 and 200),
  kategorien text[] not null check (cardinality(kategorien) between 1 and 10),
  status text not null check (status in ('entwurf', 'freigabe', 'verteilung')),
  limit_manuell int check (limit_manuell between 1 and 200),
  geloeschte_vorschlaege text[] not null default '{}',
  erstellt_am timestamptz not null default now(),
  check (unterstuetzer <= gaeste)
);
create index on public.events (organisator);

-- Personenzahlen des Organisators, ohne Namen
create table public.event_ernaehrung (
  event_id uuid not null references public.events (id) on delete cascade,
  typ text not null check (typ in ('ernaehrung', 'allergie')),
  name text not null check (char_length(name) between 1 and 40),
  anzahl int not null check (anzahl between 1 and 200),
  primary key (event_id, typ, name)
);

create table public.einladungen (
  event_id uuid primary key references public.events (id) on delete cascade,
  -- 122 zufällige Bits, nicht erratbar
  code text not null unique default replace(gen_random_uuid()::text, '-', '')
);

create table public.mitglieder (
  event_id uuid not null references public.events (id) on delete cascade,
  person_id uuid not null references public.profile (id) on delete cascade,
  status text not null check (status in ('eingeladen', 'dabei')),
  primary key (event_id, person_id)
);
create index on public.mitglieder (person_id);

create table public.positionen (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  schluessel text, -- Kurzname des Vorschlags, leer bei selbst ergänzten Positionen
  reihenfolge int not null default 1000,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  kategorie text not null check (kategorie in ('hauptgericht', 'zutaten', 'salat', 'brot', 'dips', 'snacks', 'nachtisch', 'alkoholfrei', 'alkohol', 'ausstattung')),
  menge numeric not null check (menge > 0 and menge < 1000000),
  einheit text not null check (einheit in ('g', 'l', 'Stück', 'Packungen')),
  kennzeichen text not null default '' check (kennzeichen in ('', 'vegan', 'vegetarisch', 'fisch', 'fleisch')),
  allergene text[] not null default '{}' check (cardinality(allergene) <= 30),
  hinweis text not null default '' check (char_length(hinweis) <= 200),
  manuell boolean not null default false,
  erstellt_von uuid references public.profile (id) on delete set null,
  verantwortlich uuid, -- genau eine Person oder niemand
  besorgt boolean not null default false,
  menge_neu boolean not null default false,
  spaeter_geaendert boolean not null default false,
  erstellt_am timestamptz not null default now(),
  unique (event_id, schluessel),
  -- Verantwortlich kann nur sein, wer zum Event gehört
  foreign key (event_id, verantwortlich) references public.mitglieder (event_id, person_id) on delete set null (verantwortlich)
);
create index on public.positionen (event_id, verantwortlich);
create index on public.positionen (erstellt_von);

create table public.freigaben (
  event_id uuid not null,
  person_id uuid not null,
  erstellt_am timestamptz not null default now(),
  primary key (event_id, person_id),
  foreign key (event_id, person_id) references public.mitglieder (event_id, person_id) on delete cascade
);

create table public.erinnerungen (
  event_id uuid not null,
  person_id uuid not null,
  erstellt_am timestamptz not null default now(),
  primary key (event_id, person_id),
  foreign key (event_id, person_id) references public.mitglieder (event_id, person_id) on delete cascade
);

-- ============================================================
-- HILFSFUNKTIONEN FÜR DIE ZUGRIFFSREGELN
-- ============================================================

create function privat.ist_dabei(p_event uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mitglieder where event_id = p_event and person_id = (select auth.uid()) and status = 'dabei');
$$;

create function privat.ist_beteiligt(p_event uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.mitglieder where event_id = p_event and person_id = (select auth.uid()));
$$;

create function privat.ist_organisator(p_event uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.events where id = p_event and organisator = (select auth.uid()));
$$;

-- Nur der Organisator sieht Angaben mit Namen, und nur von Personen, die beigetreten sind
create function privat.darf_ernaehrung_sehen(p_person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.mitglieder m join public.events e on e.id = m.event_id
    where m.person_id = p_person and m.status = 'dabei' and e.organisator = (select auth.uid())
  );
$$;

-- ============================================================
-- ZUGRIFFSREGELN (ROW LEVEL SECURITY)
-- ============================================================

alter table public.profile enable row level security;
alter table public.ernaehrungsprofile enable row level security;
alter table public.events enable row level security;
alter table public.event_ernaehrung enable row level security;
alter table public.einladungen enable row level security;
alter table public.mitglieder enable row level security;
alter table public.positionen enable row level security;
alter table public.freigaben enable row level security;
alter table public.erinnerungen enable row level security;

-- Alles verbieten, dann nur Lesen für Angemeldete erlauben
revoke all on public.profile, public.ernaehrungsprofile, public.events, public.event_ernaehrung, public.einladungen,
  public.mitglieder, public.positionen, public.freigaben, public.erinnerungen from anon, authenticated;
grant select on public.profile, public.ernaehrungsprofile, public.events, public.event_ernaehrung, public.einladungen,
  public.mitglieder, public.positionen, public.freigaben, public.erinnerungen to authenticated;

-- Namen sehen alle mit Konto, damit der Organisator Personen auswählen kann
create policy "Angemeldete sehen Namen" on public.profile for select to authenticated using (true);
create policy "Eigene Angaben oder als Organisator" on public.ernaehrungsprofile for select to authenticated
  using (person_id = (select auth.uid()) or privat.darf_ernaehrung_sehen(person_id));
create policy "Beteiligte sehen das Event" on public.events for select to authenticated using (privat.ist_beteiligt(id));
create policy "Mitglieder sehen die Summen" on public.event_ernaehrung for select to authenticated using (privat.ist_dabei(event_id));
create policy "Nur der Organisator sieht den Link" on public.einladungen for select to authenticated using (privat.ist_organisator(event_id));
create policy "Mitglieder sehen Mitglieder" on public.mitglieder for select to authenticated
  using (person_id = (select auth.uid()) or privat.ist_dabei(event_id));
create policy "Mitglieder sehen die Liste" on public.positionen for select to authenticated using (privat.ist_dabei(event_id));
create policy "Mitglieder sehen Freigaben" on public.freigaben for select to authenticated using (privat.ist_dabei(event_id));
create policy "Betroffene und Organisator" on public.erinnerungen for select to authenticated
  using (person_id = (select auth.uid()) or privat.ist_organisator(event_id));

-- ============================================================
-- KONTO
-- ============================================================

-- Zu jedem neuen Konto automatisch ein Profil anlegen. Der Name kommt zuerst aus der E-Mail-Adresse.
create function privat.profil_anlegen() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profile (id, name)
  values (new.id, left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'name'), ''), initcap(nullif(split_part(new.email, '@', 1), '')), 'Neu'), 60));
  return new;
end $$;
create trigger nach_neuem_konto after insert on auth.users for each row execute function privat.profil_anlegen();

-- Falls es schon Konten gibt
insert into public.profile (id, name)
select id, left(coalesce(initcap(nullif(split_part(email, '@', 1), '')), 'Neu'), 60) from auth.users;

-- Nach der ersten Anmeldung: Name festlegen und merken, dass das Startpasswort ersetzt ist
create function public.erste_anmeldung_abschliessen(p_name text) returns void
language sql security definer set search_path = '' as $$
  update public.profile set name = btrim(p_name), passwort_geaendert = true where id = (select auth.uid());
$$;

-- Ohne Einwilligung werden die Angaben zur Ernährung gelöscht
create function public.profil_speichern(p_name text, p_ernaehrung text, p_allergien text[], p_einwilligung boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.profile set name = btrim(p_name) where id = auth.uid();
  if p_einwilligung then
    insert into public.ernaehrungsprofile (person_id, ernaehrung, allergien) values (auth.uid(), p_ernaehrung, p_allergien)
    on conflict (person_id) do update set ernaehrung = excluded.ernaehrung, allergien = excluded.allergien;
  else
    delete from public.ernaehrungsprofile where person_id = auth.uid();
  end if;
end $$;

-- ============================================================
-- EVENT
-- ============================================================

create function privat.braucht_freigabe(p_essensart text) returns boolean
language sql immutable set search_path = '' as $$ select p_essensart in ('raclette', 'grillen'); $$;

-- Sperrt das Event bis zum Ende der Aktion. Gleichzeitige Klicks laufen dadurch nacheinander ab.
create function privat.event_sperren(p_event uuid, p_nur_organisator boolean default false) returns public.events
language plpgsql security definer set search_path = '' as $$
declare e public.events;
begin
  select * into e from public.events where id = p_event for update;
  if e.id is null or not privat.ist_dabei(p_event) then
    raise exception 'Dieses Event ist nicht verfügbar. Lade die Seite neu.';
  end if;
  if p_nur_organisator and e.organisator <> auth.uid() then
    raise exception 'Das darf nur die Person, die das Event organisiert.';
  end if;
  return e;
end $$;

-- Legt ein Event an oder ändert es und gleicht die Vorschläge ab:
-- * manuell geänderte und selbst ergänzte Positionen bleiben erhalten
-- * übernommene Positionen werden nie gelöscht, eine neue Menge wird markiert
-- * gelöschte Vorschläge kommen nicht zurück
create function public.event_speichern(p_event uuid, p_daten jsonb, p_vorschlaege jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  e public.events;
  v_id uuid := p_event;
  v_art text := p_daten ->> 'essensart';
  v_kategorien text[] := array(select jsonb_array_elements_text(p_daten -> 'kategorien'));
  v_start text := case when privat.braucht_freigabe(v_art) then 'entwurf' else 'verteilung' end;
  v_spaeter boolean := false;
begin
  if auth.uid() is null then raise exception 'Bitte melde dich an.'; end if;
  if jsonb_array_length(p_vorschlaege) > 200 then raise exception 'Das sind zu viele Positionen.'; end if;

  if v_id is null then
    insert into public.events (organisator, titel, datum, uhrzeit, ort, essensart, gaeste, unterstuetzer, kategorien, status)
    values (auth.uid(), btrim(p_daten ->> 'titel'), (p_daten ->> 'datum')::date, (p_daten ->> 'uhrzeit')::time, btrim(p_daten ->> 'ort'), v_art,
      (p_daten ->> 'gaeste')::int, (p_daten ->> 'unterstuetzer')::int, v_kategorien, v_start)
    returning id into v_id;
    insert into public.einladungen (event_id) values (v_id);
    insert into public.mitglieder (event_id, person_id, status) values (v_id, auth.uid(), 'dabei');
  else
    e := privat.event_sperren(v_id, true);
    if e.essensart <> v_art then
      -- Andere Essensart: Liste und Freigabe beginnen von vorn
      delete from public.freigaben where event_id = v_id;
      delete from public.erinnerungen where event_id = v_id;
      update public.positionen set verantwortlich = null, besorgt = false, menge_neu = false, spaeter_geaendert = false,
        kategorie = case when v_art = 'raclette' and kategorie = 'hauptgericht' then 'zutaten' else kategorie end
      where event_id = v_id;
      update public.events set status = v_start, geloeschte_vorschlaege = '{}' where id = v_id;
    else
      v_spaeter := privat.braucht_freigabe(v_art) and e.status = 'verteilung';
    end if;
    update public.events set titel = btrim(p_daten ->> 'titel'), datum = (p_daten ->> 'datum')::date, uhrzeit = (p_daten ->> 'uhrzeit')::time,
      ort = btrim(p_daten ->> 'ort'), essensart = v_art, gaeste = (p_daten ->> 'gaeste')::int, unterstuetzer = (p_daten ->> 'unterstuetzer')::int,
      kategorien = v_kategorien
    where id = v_id;
  end if;

  -- Personenzahlen neu schreiben
  delete from public.event_ernaehrung where event_id = v_id;
  insert into public.event_ernaehrung (event_id, typ, name, anzahl)
  select v_id, x.typ, x.name, x.anzahl from jsonb_to_recordset(p_daten -> 'ernaehrung') as x (typ text, name text, anzahl int) where x.anzahl > 0;
  if (select coalesce(sum(anzahl), 0) from public.event_ernaehrung where event_id = v_id and typ = 'ernaehrung') > (p_daten ->> 'gaeste')::int then
    raise exception 'Du hast mehr Personen mit besonderer Ernährung angegeben als Gäste. Passe die Zahlen an.';
  end if;

  -- Vorschläge einfügen oder aktualisieren
  insert into public.positionen as p (event_id, schluessel, reihenfolge, name, kategorie, menge, einheit, kennzeichen, allergene, hinweis, spaeter_geaendert)
  select v_id, x.schluessel, x.nr, x.name, x.kategorie, x.menge, x.einheit, x.kennzeichen, array(select jsonb_array_elements_text(x.allergene)), x.hinweis, v_spaeter
  from rows from (jsonb_to_recordset(p_vorschlaege) as (schluessel text, name text, kategorie text, menge numeric, einheit text, kennzeichen text, allergene jsonb, hinweis text))
    with ordinality as x (schluessel, name, kategorie, menge, einheit, kennzeichen, allergene, hinweis, nr)
  where x.schluessel is not null
    and not exists (select 1 from public.events ev where ev.id = v_id and x.schluessel = any (ev.geloeschte_vorschlaege))
  on conflict (event_id, schluessel) do update set
    reihenfolge = excluded.reihenfolge, name = excluded.name, kategorie = excluded.kategorie, menge = excluded.menge, einheit = excluded.einheit,
    kennzeichen = excluded.kennzeichen, allergene = excluded.allergene, hinweis = excluded.hinweis,
    menge_neu = p.menge_neu or (p.verantwortlich is not null and p.menge <> excluded.menge),
    spaeter_geaendert = p.spaeter_geaendert or (v_spaeter and p.menge <> excluded.menge)
  where not p.manuell;

  -- Nicht mehr passende Vorschläge entfernen
  delete from public.positionen p
  where p.event_id = v_id and p.schluessel is not null and not p.manuell and p.verantwortlich is null
    and not exists (select 1 from jsonb_array_elements(p_vorschlaege) j where j ->> 'schluessel' = p.schluessel);

  return v_id;
end $$;

create function public.event_loeschen(p_event uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privat.event_sperren(p_event, true);
  delete from public.events where id = p_event;
end $$;

-- Leeres Limit bedeutet: automatisch berechnen
create function public.limit_setzen(p_event uuid, p_limit int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privat.event_sperren(p_event, true);
  update public.events set limit_manuell = p_limit where id = p_event;
end $$;

-- ============================================================
-- EINLADUNG UND BEITRITT
-- ============================================================

create function public.personen_einladen(p_event uuid, p_personen uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privat.event_sperren(p_event, true);
  insert into public.mitglieder (event_id, person_id, status)
  select p_event, id, 'eingeladen' from public.profile where id = any (p_personen)
  on conflict do nothing;
end $$;

create function public.link_erneuern(p_event uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privat.event_sperren(p_event, true);
  update public.einladungen set code = replace(gen_random_uuid()::text, '-', '') where event_id = p_event;
end $$;

-- Findet das Event zu einem Code oder zu einer persönlichen Einladung
create function privat.einladung_finden(p_code text, p_event uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select event_id from public.einladungen where code = p_code),
    (select event_id from public.mitglieder where event_id = p_event and person_id = auth.uid())
  );
$$;

-- Zeigt vor dem Beitritt nur die Eckdaten, keine Liste und keine Personen
create function public.einladung_ansehen(p_code text default null, p_event uuid default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', e.id, 'titel', e.titel, 'datum', e.datum, 'uhrzeit', to_char(e.uhrzeit, 'HH24:MI'), 'ort', e.ort,
    'essensart', e.essensart, 'gaeste', e.gaeste, 'organisator', p.name,
    'dabei', exists (select 1 from public.mitglieder m where m.event_id = e.id and m.person_id = auth.uid() and m.status = 'dabei'))
  from public.events e join public.profile p on p.id = e.organisator
  where auth.uid() is not null and e.id = privat.einladung_finden(p_code, p_event);
$$;

create function public.beitreten(p_code text default null, p_event uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := privat.einladung_finden(p_code, p_event);
begin
  if auth.uid() is null then raise exception 'Bitte melde dich an.'; end if;
  if v_id is null then raise exception 'Dieser Einladungslink gilt nicht mehr. Bitte um einen neuen Link.'; end if;
  perform 1 from public.events where id = v_id for update;
  insert into public.mitglieder (event_id, person_id, status) values (v_id, auth.uid(), 'dabei')
  on conflict (event_id, person_id) do update set status = 'dabei';
  return v_id;
end $$;

create function public.einladung_ablehnen(p_event uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.mitglieder where event_id = p_event and person_id = auth.uid() and status = 'eingeladen';
$$;

-- ============================================================
-- FREIGABE (RACLETTE UND GRILLEN)
-- ============================================================

-- Öffnet die Verteilung, sobald alle Beigetretenen freigegeben haben
create function privat.freigabe_pruefen(p_event uuid) returns void
language sql security definer set search_path = '' as $$
  update public.events e set status = 'verteilung'
  where e.id = p_event and e.status = 'freigabe'
    and exists (select 1 from public.mitglieder m where m.event_id = e.id and m.status = 'dabei')
    and not exists (
      select 1 from public.mitglieder m where m.event_id = e.id and m.status = 'dabei'
        and not exists (select 1 from public.freigaben f where f.event_id = m.event_id and f.person_id = m.person_id)
    );
$$;

create function public.freigabe_starten(p_event uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.events := privat.event_sperren(p_event, true);
begin
  if e.status <> 'entwurf' then raise exception 'Die Freigabe läuft schon.'; end if;
  if (select count(*) from public.mitglieder where event_id = p_event and status = 'dabei') < 2 then
    raise exception 'Noch ist niemand außer dir dabei. Lade zuerst Unterstützer:innen ein.';
  end if;
  if not exists (select 1 from public.positionen where event_id = p_event) then
    raise exception 'Die Liste ist leer. Füge zuerst eine Position hinzu.';
  end if;
  update public.events set status = 'freigabe' where id = p_event;
  -- Wer die Freigabe startet, hat die Liste geprüft
  insert into public.freigaben (event_id, person_id) values (p_event, auth.uid()) on conflict do nothing;
end $$;

create function public.liste_freigeben(p_event uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.events := privat.event_sperren(p_event);
begin
  if e.status = 'entwurf' then raise exception 'Die Liste ist noch im Entwurf. Warte, bis die Freigabe startet.'; end if;
  if e.status = 'verteilung' then return; end if;
  insert into public.freigaben (event_id, person_id) values (p_event, auth.uid()) on conflict do nothing;
  delete from public.erinnerungen where event_id = p_event and person_id = auth.uid();
  perform privat.freigabe_pruefen(p_event);
end $$;

create function public.erinnern(p_event uuid, p_person uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.events := privat.event_sperren(p_event, true);
begin
  if e.status <> 'freigabe' then raise exception 'Gerade läuft keine Freigabe.'; end if;
  if exists (select 1 from public.freigaben where event_id = p_event and person_id = p_person) then
    raise exception 'Diese Person hat die Liste schon freigegeben.';
  end if;
  if not exists (select 1 from public.mitglieder where event_id = p_event and person_id = p_person and status = 'dabei') then
    raise exception 'Diese Person gehört nicht zum Event.';
  end if;
  insert into public.erinnerungen (event_id, person_id) values (p_event, p_person)
  on conflict (event_id, person_id) do update set erstellt_am = now();
end $$;

-- Löscht jemand sein Konto, darf das die Freigabe nicht blockieren
create function privat.nach_mitglied_entfernt() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform privat.freigabe_pruefen(old.event_id);
  return null;
end $$;
create trigger nach_mitglied_entfernt after delete on public.mitglieder for each row execute function privat.nach_mitglied_entfernt();

-- ============================================================
-- POSITIONEN
-- ============================================================

create function privat.darf_ergaenzen(e public.events) returns boolean
language sql stable set search_path = '' as $$
  -- Raclette und Grillen: Unterstützer:innen ergänzen nur während der Freigabe
  select e.organisator = auth.uid() or not privat.braucht_freigabe(e.essensart) or e.status = 'freigabe';
$$;

-- Sperrt erst das Event, dann liest sie die Position
create function privat.position_holen(p_position uuid) returns public.positionen
language plpgsql security definer set search_path = '' as $$
declare p public.positionen; v_event uuid;
begin
  select event_id into v_event from public.positionen where id = p_position;
  perform privat.event_sperren(v_event);
  select * into p from public.positionen where id = p_position;
  if p.id is null then raise exception 'Diese Position gibt es nicht mehr.'; end if;
  return p;
end $$;

create function privat.darf_bearbeiten(e public.events, p public.positionen) returns boolean
language sql stable set search_path = '' as $$
  select e.organisator = auth.uid()
    or (p.erstellt_von = auth.uid() and (p.verantwortlich is null or p.verantwortlich = auth.uid()) and privat.darf_ergaenzen(e));
$$;

create function public.position_speichern(p_event uuid, p_position uuid, p_name text, p_kategorie text, p_menge numeric, p_einheit text, p_kennzeichen text, p_allergene text[])
returns void
language plpgsql security definer set search_path = '' as $$
declare
  e public.events := privat.event_sperren(p_event);
  p public.positionen;
  v_spaeter boolean := privat.braucht_freigabe(e.essensart) and e.status = 'verteilung';
begin
  if e.essensart = 'raclette' and p_kategorie = 'hauptgericht' then raise exception 'Bei Raclette sind die Zutaten das Hauptgericht. Wähle „Zutaten“.'; end if;
  if p_position is null then
    if not privat.darf_ergaenzen(e) then raise exception 'Die Liste ist freigegeben. Nur die organisierende Person kann sie noch ändern.'; end if;
    if (select count(*) from public.positionen where event_id = p_event) >= 200 then raise exception 'Die Liste ist voll. Lösche zuerst eine Position.'; end if;
    insert into public.positionen (event_id, name, kategorie, menge, einheit, kennzeichen, allergene, manuell, erstellt_von, spaeter_geaendert)
    values (p_event, btrim(p_name), p_kategorie, p_menge, p_einheit, p_kennzeichen, p_allergene, true, auth.uid(), v_spaeter);
  else
    select * into p from public.positionen where id = p_position and event_id = p_event;
    if p.id is null then raise exception 'Diese Position gibt es nicht mehr.'; end if;
    if not privat.darf_bearbeiten(e, p) then raise exception 'Du kannst nur eigene Positionen ändern, die noch niemand anderes übernommen hat.'; end if;
    update public.positionen set name = btrim(p_name), kategorie = p_kategorie, menge = p_menge, einheit = p_einheit, kennzeichen = p_kennzeichen,
      allergene = p_allergene, manuell = true, spaeter_geaendert = v_spaeter, menge_neu = coalesce(verantwortlich <> auth.uid(), false)
    where id = p_position;
  end if;
end $$;

create function public.position_loeschen(p_position uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.positionen := privat.position_holen(p_position); e public.events;
begin
  select * into e from public.events where id = p.event_id;
  if not privat.darf_bearbeiten(e, p) then raise exception 'Du kannst nur eigene Positionen löschen, die noch niemand anderes übernommen hat.'; end if;
  if p.schluessel is not null then
    update public.events set geloeschte_vorschlaege = array_append(geloeschte_vorschlaege, p.schluessel) where id = p.event_id;
  end if;
  delete from public.positionen where id = p_position;
end $$;

-- Gemeinsame Prüfung für Übernehmen und Zuweisen: Status, Doppelbelegung, Limit
create function privat.position_vergeben(p_position uuid, p_person uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  p public.positionen := privat.position_holen(p_position);
  e public.events;
  v_limit int;
  v_anzahl int;
  v_name text;
begin
  select * into e from public.events where id = p.event_id;
  if e.status <> 'verteilung' then raise exception 'Die Liste ist noch nicht von allen freigegeben.'; end if;
  if p.verantwortlich is not null then
    select name into v_name from public.profile where id = p.verantwortlich;
    raise exception '„%“ hat schon % übernommen. Wähle eine andere Position.', p.name, v_name;
  end if;
  if not exists (select 1 from public.mitglieder where event_id = e.id and person_id = p_person and status = 'dabei') then
    raise exception 'Diese Person ist noch nicht dabei.';
  end if;

  -- Limit = Positionen ÷ Unterstützer:innen, aufgerundet; ein festgelegtes Limit hat Vorrang
  select coalesce(e.limit_manuell, ceil(count(*)::numeric / e.unterstuetzer)::int), count(*) filter (where verantwortlich = p_person)
    into v_limit, v_anzahl from public.positionen where event_id = e.id;
  if v_anzahl >= v_limit then
    if p_person = auth.uid() then
      raise exception 'Du hast schon % von % ausgewählt. Trage dich zuerst bei einer anderen Position aus.', v_anzahl, v_limit;
    end if;
    select name into v_name from public.profile where id = p_person;
    raise exception '% hat schon % von %. Wähle jemand anderen oder erhöhe das Limit.', v_name, v_anzahl, v_limit;
  end if;

  update public.positionen set verantwortlich = p_person, besorgt = false, menge_neu = false where id = p_position;
end $$;

create function public.position_uebernehmen(p_position uuid) returns void
language sql security definer set search_path = '' as $$ select privat.position_vergeben(p_position, auth.uid()); $$;

create function public.position_zuweisen(p_position uuid, p_person uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.positionen p join public.events e on e.id = p.event_id where p.id = p_position and e.organisator = auth.uid()) then
    raise exception 'Das darf nur die Person, die das Event organisiert.';
  end if;
  perform privat.position_vergeben(p_position, p_person);
end $$;

create function public.position_austragen(p_position uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.positionen := privat.position_holen(p_position);
begin
  if p.verantwortlich is distinct from auth.uid() and not privat.ist_organisator(p.event_id) then
    raise exception 'Du kannst nur dich selbst austragen.';
  end if;
  update public.positionen set verantwortlich = null, besorgt = false, menge_neu = false where id = p_position;
end $$;

create function public.position_besorgt(p_position uuid, p_besorgt boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.positionen := privat.position_holen(p_position);
begin
  if p.verantwortlich is distinct from auth.uid() then raise exception 'Abhaken kann nur, wer die Position übernommen hat.'; end if;
  update public.positionen set besorgt = p_besorgt, menge_neu = false where id = p_position;
end $$;

-- ============================================================
-- AUSFÜHRUNGSRECHTE: nur Angemeldete, nie Unangemeldete
-- ============================================================

revoke execute on all functions in schema public, privat from public, anon, authenticated;
grant execute on function
  public.erste_anmeldung_abschliessen(text), public.profil_speichern(text, text, text[], boolean),
  public.event_speichern(uuid, jsonb, jsonb), public.event_loeschen(uuid), public.limit_setzen(uuid, int),
  public.personen_einladen(uuid, uuid[]), public.link_erneuern(uuid), public.einladung_ansehen(text, uuid), public.beitreten(text, uuid), public.einladung_ablehnen(uuid),
  public.freigabe_starten(uuid), public.liste_freigeben(uuid), public.erinnern(uuid, uuid),
  public.position_speichern(uuid, uuid, text, text, numeric, text, text, text[]), public.position_loeschen(uuid),
  public.position_uebernehmen(uuid), public.position_zuweisen(uuid, uuid), public.position_austragen(uuid), public.position_besorgt(uuid, boolean)
to authenticated;
-- Diese Hilfsfunktionen brauchen die Zugriffsregeln
grant execute on function privat.ist_dabei(uuid), privat.ist_beteiligt(uuid), privat.ist_organisator(uuid), privat.darf_ernaehrung_sehen(uuid) to authenticated;
