import { test, expect } from '@playwright/test'

test('뒤늦게 읽힌 이전 백업은 마지막에 선택한 교체 대상을 바꾸지 않는다', async ({ page }) => {
  await page.addInitScript(() => {
    const text = File.prototype.text
    File.prototype.text = async function () {
      if (this.name === 'first.json') {
        const wait = new Promise<void>((resolve) =>
          window.addEventListener('finish-first-file', () => resolve(), { once: true }),
        )
        document.body.dataset.reading = 'yes'
        await wait
      }
      const result = await text.call(this)
      if (this.name === 'first.json') document.body.dataset.reading = 'done'
      return result
    }
  })
  await page.goto('/')
  await page.getByRole('button', { name: '백업', exact: true }).click()
  const input = page.locator('input[type=file]')
  const select = (name: string, favorites: string[]) =>
    input.setInputFiles({
      name,
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ version: 1, favorites, pantry: [], meals: {}, checked: {} })),
    })
  await select('first.json', ['102'])
  await expect(page.locator('body')).toHaveAttribute('data-reading', 'yes')
  await select('last.json', ['101', 'soy-egg'])
  const preview = page.locator('.confirm-panel')
  await expect(preview).toContainText('찜 2개')
  await page.evaluate(() => window.dispatchEvent(new Event('finish-first-file')))
  await expect(page.locator('body')).toHaveAttribute('data-reading', 'done')
  await page.evaluate(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  )
  await page.getByRole('button', { name: '확인하고 교체' }).click()
  const ids = await page.evaluate(() => JSON.parse(localStorage.getItem('random-receipy:book:v1')!).favorites)
  expect(ids).toEqual(['101', 'soy-egg'])
})
