import { defineConfig, devices } from "@playwright/test";

const pages = process.env.E2E_PAGES === "1";
const port = 4173;
const origin = `http://127.0.0.1:${port}`;
const baseURL = pages ? `${origin}/claimly/` : origin;

export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    trace: "retain-on-failure",
  },
  webServer: {
    command: pages
      ? "pnpm build && node scripts/serve-pages.mjs"
      : "pnpm dev --host 127.0.0.1 --port 4173",
    url: baseURL,
    reuseExistingServer: false,
    timeout: pages ? 120_000 : 30_000,
  },
});
