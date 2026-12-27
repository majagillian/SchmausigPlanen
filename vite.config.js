import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  // Relativer Basis-Pfad: läuft auf GitHub Pages in jedem Unterordner
  base: './',
  plugins: [
    // Formulare lesen ihre Startwerte absichtlich nur einmal, daher diesen Hinweis ausblenden
    svelte({ compilerOptions: { warningFilter: (w) => w.code !== 'state_referenced_locally' } }),
  ],
  test: { include: ['tests/**/*.test.js'] },
});
