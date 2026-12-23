import { expect, test, type Page } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

async function start(page: Page, portable = false) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.clock.setFixedTime(new Date('2026-12-24T00:00:00Z'))
  await page.goto(portable ? pathToFileURL(resolve('dist/hangeureut.html')).href : '/')
  await button('새우 두부 계란찜 자세히 보기').click()
  await page.getByRole('checkbox', { name: /^달걀/ }).check()
  await page.getByLabel('식단 날짜').fill('2026-12-28')
  await button('식단에 담기').click()
  await page.getByRole('checkbox', { name: '연두부', exact: true }).check()
  await button('빈 날 메뉴 추천').click()
  return button
}

for (const mode of ['web', 'portable']) {
  test(mode + ' 빈 날 추천을 미리 확인하고 교환·인원 변경·되돌리기', async ({ page }, testInfo) => {
    const button = await start(page, mode === 'portable')
    const dialog = page.getByRole('dialog', { name: '빈 날 메뉴 추천' })
    const proposed = dialog.locator('.suggestion-days b')
    await expect(dialog.getByRole('checkbox', { name: '12. 28. 추천' })).toBeDisabled()
    await expect(button('4일 식단에 담기')).toBeEnabled()
    const initial = await proposed.allTextContents()
    expect(initial.length).toBe(5)
    expect(new Set(initial).size).toBe(5)
    await button('12. 29. 메뉴를 12. 30. 메뉴와 교환').click()
    expect((await proposed.allTextContents()).slice(0, 3)).toEqual([initial[0], initial[2], initial[1]])
    await dialog.getByLabel('집에 있는 재료').selectOption('달걀')
    await expect(button('0일 식단에 담기')).toBeDisabled()
    await dialog.getByLabel('집에 있는 재료').selectOption('')
    await dialog.getByLabel('추천 자료').selectOption('saved')
    await expect(button('0일 식단에 담기')).toBeDisabled()
    await dialog.getByLabel('추천 자료').selectOption('kitchen')
    await dialog.getByLabel('인원').selectOption('3')
    await dialog.getByLabel('조리 시간').selectOption('30')
    await dialog.getByRole('checkbox', { name: '1. 1. 추천' }).uncheck()
    const days = await proposed.allTextContents()
    await button('12. 29. 다시 추천').click()
    const changed = await proposed.allTextContents()
    expect(changed[1]).not.toBe(days[1])
    expect(changed.slice(2)).toEqual(days.slice(2))
    for (const width of [testInfo.project.name === 'desktop' ? 1376 : 390, 320]) {
      await page.setViewportSize({ width, height: 890 })
      expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
      if (mode === 'web') await page.screenshot({ path: testInfo.outputPath('추천-' + width + '.png') })
    }
    await button('5일 식단에 담기').click()
    await expect(page.locator('.week .menu')).toHaveCount(6)
    await expect(page.locator('.week .menu small').nth(1)).toHaveText('3인분')
    await expect(button('1. 1. 메뉴 고르기')).toBeVisible()
    await button('추천 담기 되돌리기').click()
    await expect(page.locator('.week .menu')).toHaveCount(1)
    await expect(page.getByRole('checkbox', { name: '연두부', exact: true })).toBeChecked()
    await button('빈 날 메뉴 추천').click()
    await button('4일 식단에 담기').click()
    await page.reload()
    await button('주간 식단').click()
    await button('다음 주').click()
    await expect(page.locator('.week .menu')).toHaveCount(5)
    await expect(button('추천 담기 되돌리기')).toHaveCount(0)
  })
}

test('다른 탭에서 바뀐 식단은 이전 추천으로 덮어쓰지 않는다', async ({ context, page }) => {
  const button = await start(page)
  const other = await context.newPage()
  await other.goto('/?r=102')
  await other.getByLabel('식단 날짜').fill('2026-12-30')
  await other.getByRole('button', { name: '식단에 담기' }).click()
  await expect(page.getByRole('alert')).toContainText('다른 창')
  await expect(button('4일 식단에 담기')).toBeDisabled()
  await button('취소').click()
  await expect(page.locator('.week .menu')).toHaveCount(2)
  await other.close()
})
