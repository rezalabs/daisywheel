import { defineConfig, devices } from '@playwright/test';

/** Serves the build from a port of its own: 16909 belongs to the dev server,
 *  and reusing whatever holds it would test a different site. */
const PORT = 32094;

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  fullyParallel: true,
  workers: 1,
  retries: 2,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx astro preview --port ${PORT}`,
    url: `http://localhost:${PORT}/daisywheel/`,
    /* Always start the server below so the suite tests dist/, never a
     * process left on the port by something else. */
    reuseExistingServer: false,
    timeout: 45_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
});
