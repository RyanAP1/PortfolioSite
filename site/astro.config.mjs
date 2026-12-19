import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Astro 7 changed the default to 'jsx', which drops whitespace between
  // inline elements. Keep the Astro 5/6 behavior.
  compressHTML: true,
  vite: {
    plugins: [tailwindcss()],
    build: {
      // Astro 7 minifies CSS with Lightning CSS targeting esnext, which can
      // strip vendor prefixes (e.g. -webkit-backdrop-filter). Match
      // Tailwind CSS v4's supported browsers instead.
      cssTarget: ['chrome111', 'edge111', 'firefox128', 'safari16.4', 'ios16.4'],
    },
  },
});
