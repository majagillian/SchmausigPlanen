import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => ({
  // Relativer Basis-Pfad: läuft auf GitHub Pages in jedem Unterordner
  base: './',
  plugins: [
    // Formulare lesen ihre Startwerte absichtlich nur einmal, daher diesen Hinweis ausblenden
    svelte({ compilerOptions: { warningFilter: (w) => w.code !== 'state_referenced_locally' } }),
    ...(mode === 'einzeldatei' ? [viteSingleFile()] : []),
  ],
  build: { outDir: mode === 'einzeldatei' ? 'dist-einzeldatei' : 'dist' },
  test: { include: ['tests/**/*.test.js'] },
}));
