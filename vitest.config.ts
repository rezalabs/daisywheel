import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
  test: {
    environment: 'jsdom',
    setupFiles: ['vitest.setup.ts'],
    include: ['src/**/*.test.ts'],
    /* The first dynamic import in a run compiles the runes modules; leave
       room for a cold filesystem without masking a real hang. */
    testTimeout: 20_000,
    /* Node 25+ installs its own global localStorage, which takes precedence
     * over the storage the jsdom environment would install, so the store
     * tests would run against undefined storage. The workers start with
     * that built-in storage disabled instead of requiring an env var. */
    execArgv: ['--no-experimental-webstorage'],
  },
});
