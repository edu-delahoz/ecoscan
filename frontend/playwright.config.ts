import { defineConfig, devices } from '@playwright/test'

// Puertos propios para no chocar con `pnpm dev` ni con un backend local con datos reales.
const PUERTO_API = 8287
const PUERTO_WEB = 5287
const URL_API = `http://localhost:${PUERTO_API}`
process.env.VITE_URL_API = URL_API

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: `http://localhost:${PUERTO_WEB}`, trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: `uv run uvicorn ecoscan.main:app --port ${PUERTO_API}`,
      cwd: '../backend',
      url: `${URL_API}/salud`,
      env: { ECOSCAN_URL_BD: 'memoria', ECOSCAN_CLAVE_JWT: 'clave-solo-para-e2e-de-32-caracteres!' },
      reuseExistingServer: false,
    },
    {
      command: `pnpm exec vite --port ${PUERTO_WEB} --strictPort`,
      url: `http://localhost:${PUERTO_WEB}`,
      env: { VITE_URL_API: URL_API },
      reuseExistingServer: false,
    },
  ],
})
