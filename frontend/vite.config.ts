/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    // El manifest vive en public/ (así también lo sirve `vite dev`); el plugin solo genera el service worker,
    // que guarda el «cascarón» de la app. La API está en otro dominio y nunca pasa por la caché.
    VitePWA({
      registerType: 'autoUpdate',
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,webmanifest}'],
        navigateFallbackDenylist: [/^\/api/],
        runtimeCaching: [],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/pruebas.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
