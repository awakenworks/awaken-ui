import { defineConfig, devices } from "@playwright/test";

const port = process.env.PLAYWRIGHT_PORT ?? "4173";
const browser = process.env.PLAYWRIGHT_BROWSER ?? "chromium";
const device =
  browser === "webkit"
    ? devices["Desktop Safari"]
    : browser === "firefox"
      ? devices["Desktop Firefox"]
      : devices["Desktop Chrome"];

export default defineConfig({
  testDir: "./tests/visual",
  outputDir: "./test-results",
  reporter: "line",
  use: {
    ...device,
    baseURL: `http://127.0.0.1:${port}`,
    colorScheme: "light",
  },
  webServer: {
    command: `pnpm dev --host 127.0.0.1 --port ${port}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
  },
});
