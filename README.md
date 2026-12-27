# SchmausigPlanen

Web-App, mit der Freunde das Essen für ein gemeinsames Event planen und die Besorgungen fair aufteilen.

**Stand: Phase 3, klickbarer Prototyp.** Alle Daten sind Beispiele und liegen nur im Arbeitsspeicher. Beim Neuladen ist alles wieder auf Anfang.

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
| `npm test` | Prüft Mengen, Neuberechnung und Limit |
| `npm run build` | Erstellt die fertige App im Ordner `dist` |
| `npm run build:einzeldatei` | Erstellt die App als eine einzige HTML-Datei |

## Anmelden im Prototyp

Das Passwort wird nicht geprüft. Gib kein echtes ein.

- `lena@example.org`: organisiert zwei Events
- `tom@example.org`: Unterstützer, seine Freigabe fehlt noch
- `jonas@example.org`: erste Anmeldung mit neuem Passwort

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
    format.js              Anzeige von Mengen und Daten
    kalender.js            Kalenderdatei
    teilen.js              Teilen und Kopieren
  daten/
    speicher.svelte.js     alle Aktionen und Regeln, ab Phase 4 mit Supabase
    beispieldaten.js       Beispieldaten, entfällt in Phase 4
tests/                     automatische Tests
```
