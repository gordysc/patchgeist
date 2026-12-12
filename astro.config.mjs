import preact from '@astrojs/preact';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.SITE_URL || 'https://patchgeist.com',
  base: process.env.BASE_PATH || '/',
  integrations: [preact()],
  devToolbar: { enabled: false },
});
