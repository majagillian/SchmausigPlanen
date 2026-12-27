import { expect, it } from 'vitest';
import { alsAdresse, alsBenutzername } from '../src/logik/benutzer.js';

it('ergänzt die Endung und ignoriert Großschreibung und Leerzeichen', () => expect(alsAdresse(' Lena ')).toBe('lena@schmausigplanen.invalid'));
it('lässt echte E-Mail-Adressen unverändert', () => expect(alsAdresse('lena@example.org')).toBe('lena@example.org'));
it('zeigt nur den Benutzernamen an', () => {
  expect(alsBenutzername('lena@schmausigplanen.invalid')).toBe('lena');
  expect(alsBenutzername('lena@example.org')).toBe('lena@example.org');
});
