import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://wato787.com',
  integrations: [react()],
  output: 'static',
});
