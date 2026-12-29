import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3011";
const apiURL = "http://127.0.0.1:8011";

export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  timeout: 60000,
  use: { baseURL, trace: "retain-on-failure" },
  webServer: [
    {
      command: "backend/.venv/bin/python tests/e2e/server.py",
      url: apiURL + "/healthz",
      gracefulShutdown: { signal: "SIGINT", timeout: 5000 },
    },
    {
      command: "yarn dev --hostname 127.0.0.1 --port 3011",
      url: baseURL,
      env: { DJANGO_API_URL: apiURL, GOOGLE_MAPS_API_KEY: "playwright" },
    },
  ],
});
