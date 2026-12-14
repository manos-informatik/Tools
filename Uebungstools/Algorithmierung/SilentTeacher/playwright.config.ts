import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4186/Tools/Uebungstools/Algorithmierung/SilentTeacher/'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  timeout: 60_000,
  use: { baseURL, reducedMotion: 'reduce', actionTimeout: 4500 },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
  webServer: { command: 'node scripts/preview.mjs', url: baseURL },
  workers: 2,
})
