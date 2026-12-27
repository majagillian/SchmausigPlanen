# SchmausigPlanen

Web-App, mit der Freunde das Essen für ein gemeinsames Event planen und die Besorgungen fair aufteilen.

**Stand: Phase 5, MVP mit Supabase und automatischen Tests.** Der klickbare Prototyp mit Beispieldaten steckt im ersten Commit.

## Starten

Du brauchst [Node.js](https://nodejs.org) ab Version 22.12.

```
npm install
npm run dev
```

Öffne danach die Adresse, die im Fenster angezeigt wird.

| Befehl | Wirkung |
|---|---|
| `npm run dev` | Startet die App zum Entwickeln |
| `npm test` | Prüft Mengen, Limit, Doppelbelegung, Beitritt, Freigabe und Zugriffsrechte |
| `npm run build` | Erstellt die fertige App im Ordner `dist` |

## Supabase einrichten

Das Projekt ist schon eingerichtet: Die Schritte 1 und 2 sind erledigt. Sie sind nur nötig, wenn du ein neues Projekt anlegst.

1. **Tabellen anlegen:** Öffne in Supabase den SQL Editor, füge nacheinander den Inhalt der Dateien aus `supabase/migrations/` ein und führe jede einmal aus, die älteste zuerst.
2. **Schlüssel eintragen:** Kopiere den *publishable key* in `src/daten/konfiguration.js`. Der *secret key* gehört niemals in dieses Projekt.
3. **Registrierung abschalten:** Verbiete in den Einstellungen unter Authentication neue Registrierungen. Sonst kann sich jeder selbst ein Konto anlegen.
4. **Konten anlegen:** Lege unter Authentication > Users jede Person als `benutzername@schmausigplanen.invalid` mit eigenem Startpasswort an, zum Beispiel `lena@schmausigplanen.invalid`. Lass „Auto Confirm User“ eingeschaltet. In der App reicht dann `lena`. Bei der ersten Anmeldung wählt jede Person Namen und Passwort selbst.

## Veröffentlichen

Jede Änderung an `main` wird automatisch getestet und auf GitHub Pages gestellt. Einmalig nötig: Settings > Pages > Source auf „GitHub Actions“ stellen.

## So sind die Daten geschützt

- Die App darf Tabellen nur lesen, und nur die Zeilen, die Row Level Security erlaubt.
- Alle Änderungen laufen über Datenbank-Funktionen. Sie prüfen Limit, Doppelbelegung und Freigabe.
- Allergien und Ernährung mit Namen sieht nur die Person selbst und der Organisator eines Events, dem sie beigetreten ist.
- Namen aller Konten sehen alle Angemeldeten, damit man Personen einladen kann.

## Dateistruktur

```
index.html                 Startseite der App
vite.config.js             Einstellungen für den Bau der App
src/
  main.js                  Startpunkt
  App.svelte               Grundgerüst, wählt den passenden Screen
  router.svelte.js         Adressen hinter dem #, z. B. #/event/123
  stile.css                Farben, Schriften, Knöpfe, Felder
  schriften/               Fredoka und Open Sans mit Lizenzen
  screens/                 eine Datei pro Screen
  komponenten/             wiederverwendbare Bausteine
  logik/
    richtwerte.js          Mengen pro Person, hier leicht änderbar
    mengen.js              Berechnung, Runden, Aufteilen
    limit.js               faire Verteilung
    benutzer.js            Benutzername und Konto-Adresse
    format.js              Anzeige von Mengen und Daten
    kalender.js            Kalenderdatei
    teilen.js              Teilen und Kopieren
  daten/
    konfiguration.js       Adresse und öffentlicher Schlüssel von Supabase
    supabase.js            Verbindung zu Supabase
    speicher.svelte.js     lädt Daten und führt alle Aktionen aus
supabase/migrations/       Tabellen, Zugriffsregeln und Funktionen
tests/                     automatische Tests, laufen ohne Verbindung zu Supabase
.github/workflows/         Veröffentlichung auf GitHub Pages
```
