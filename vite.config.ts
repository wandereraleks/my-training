
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/my-training/',

  plugins: [
    react(),

    VitePWA({
  registerType: 'prompt',
  injectRegister: null,

  includeAssets: [
    'icon.svg',
    'apple-touch-icon.png',
  ],

      manifest: {
        id: './',
        name: 'My Training',
        short_name: 'My Training',
        description: 'Персональный дневник тренировок',

        lang: 'ru',

        theme_color: '#15803d',
        background_color: '#f5f6f8',

        display: 'standalone',

        start_url: './',
        scope: './',

        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
        ],
      },

     
workbox: {
  globPatterns: [
    '**/*.{js,css,html,ico,png,jpg,jpeg,webp,svg,woff2,wasm}',
  ],

  cleanupOutdatedCaches: true,

  maximumFileSizeToCacheInBytes:
    10 * 1024 * 1024,
},


      devOptions: {
        enabled: false,
      },
    }),
  ],
});
