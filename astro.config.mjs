import { defineConfig } from 'astro/config';

// The site's public address. Used for canonical links and the sitemap.
export default defineConfig({
  site: 'https://northsidequests.com',
  // Never inline scripts into the HTML. That lets the Content-Security-Policy say script-src 'self' without
  // 'unsafe-inline' (see public/_headers).
  vite: { build: { assetsInlineLimit: 0 } },
});
