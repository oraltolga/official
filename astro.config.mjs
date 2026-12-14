import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://verluna.de',
  output: 'static',
  integrations: [
    react(),
    sitemap({
      filter: (page) =>
        !page.endsWith('/confirm/') &&
        !page.endsWith('/chaos/') &&
        !page.endsWith('/confirm') &&
        !page.endsWith('/chaos'),
      serialize: (item) => {
        if (item.url !== 'https://verluna.de/' && item.url.endsWith('/')) {
          return { ...item, url: item.url.replace(/\/+$/, '') };
        }
        return item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
