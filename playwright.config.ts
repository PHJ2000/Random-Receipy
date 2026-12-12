import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 26808 --strictPort',
    port: 26808,
    reuseExistingServer: false,
  },
  use: {
    baseURL: 'http://127.0.0.1:26808',
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1376, height: 930 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 } } },
  ],
})
