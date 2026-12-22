import { defineConfig } from 'astro/config';

// Strict CSP (script-src 'self'): never inline scripts or styles into the HTML.
export default defineConfig({
  site: 'https://yakubu.techoveridehub.com',
  build: { inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
});
