import { defineConfig } from "@playwright/test";

const API_PORT = 8001;
const WEB_PORT = 5174;
const PYTHON = process.env.GLIDE_PYTHON ?? "python3";

// Separate ports and a disposable database keep browser tests away from a
// running development copy of GLIDE.
export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  workers: 4,
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: `${PYTHON} tests/e2e_server.py`,
      cwd: "../backend",
      env: { E2E_API_PORT: String(API_PORT), FRONTEND_URL: `http://localhost:${WEB_PORT}` },
      url: `http://127.0.0.1:${API_PORT}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      command: `npm run dev -- --port ${WEB_PORT} --strictPort`,
      env: { VITE_API_BASE_URL: `http://127.0.0.1:${API_PORT}` },
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
});
