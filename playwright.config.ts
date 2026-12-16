import { defineConfig } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/cybersecurity_tycoon/`,
    trace: 'off',
  },
  projects: [
    {
      name: 'pc',
      use: { viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'telephone',
      use: { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
    },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/cybersecurity_tycoon/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
