import { defineConfig } from '@playwright/test'

function browser() {
  const engine = process.env.ENGINE || 'chromium'
  if (engine === 'chromium' || engine === 'webkit' || engine === 'firefox') return engine
  throw Error('ENGINE must be chromium, firefox or webkit')
}
const browserName = browser()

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
    browserName,
    channel: browserName === 'chromium' ? process.env.PLAYWRIGHT_CHANNEL : undefined,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1376, height: 930 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 } } },
  ],
})
