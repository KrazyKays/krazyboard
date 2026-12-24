import { defineConfig, devices } from '@playwright/test';

// Sessions cloud : seul Chromium est préinstallé, à cet emplacement (AGENTS.md §7).
const executablePath = process.env.CLAUDE_CODE_REMOTE === 'true' ? '/opt/pw-browsers/chromium' : undefined;

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:4173/krazyboard/',
    launchOptions: { executablePath },
  },
  projects: [
    { name: 'iphone', use: { ...devices['iPhone 15'], browserName: 'chromium' } },
    { name: 'pixel', use: { ...devices['Pixel 7'], browserName: 'chromium' } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], browserName: 'chromium' } },
  ],
  // On teste ce qui sera déployé : dist/ servi sous /krazyboard/.
  webServer: {
    command: 'npm run build && node scripts/serveur.js dist 4173',
    url: 'http://localhost:4173/krazyboard/',
    reuseExistingServer: !process.env.CI,
  },
});
