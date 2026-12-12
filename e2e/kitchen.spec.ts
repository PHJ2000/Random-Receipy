import { test, expect } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'

for (const mode of ['web', 'portable']) {
  test(mode + ' 검색부터 식단, 백업과 복원까지', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('request', (req) => {
      const parsed = new URL(req.url())
      if (
        (mode === 'portable' && parsed.protocol.startsWith('http')) ||
        (parsed.protocol.startsWith('http') && parsed.hostname !== '127.0.0.1')
      )
        errors.push(req.url())
    })
    const visit = mode === 'portable' ? pathToFileURL(resolve('dist/hangeureut.html')).href : '/'
    const button = (name: string) => page.getByRole('button', { name, exact: true })
    await page.goto(visit)
    await expect(page.locator('.recipe-tile')).toHaveCount(24)
    await page.getByLabel('재료 검색').fill('계란, 밥, 김치')
    await button('찾기').click()
    await expect(page.locator('.recipe-tile')).toHaveCount(1)
    await button('김치볶음밥 찜').click()
    await button('김치볶음밥 자세히 보기').click()
    await button('1인분 늘리기').click()
    await expect(page.locator('.ingredients')).toContainText('3공기')
    await page.locator('.directions li button').first().click()
    await expect(page.locator('.directions h3')).toContainText('1 / 5')
    await page.getByRole('checkbox', { name: /^김치/ }).check()
    await page.getByLabel('식단 날짜').fill('2027-01-01')
    await button('식단에 담기').click()
    await expect(page.locator('.menu')).toContainText('3인분')
    await expect(page.locator('.groceries')).not.toContainText('김치')
    await expect(page.locator('.groceries')).toContainText('3공기')
    await page.getByRole('checkbox', { name: /^밥/ }).check()
    await expect(page.locator('.shopping h2')).toContainText('1 /')
    await button('백업').click()
    const download = page.waitForEvent('download')
    await button('백업 내려받기').click()
    const file = await readFile(await (await download).path())
    const data = JSON.parse(file.toString())
    expect(data.favorites).toEqual(['102'])
    expect(data.checked['2026-12-28']).toEqual(['밥 3공기'])
    await page.reload()
    await expect(page.locator('nav')).toContainText('찜한 요리1')
    await button('김치볶음밥 찜').click()
    await button('백업').click()
    const input = page.locator('input[type=file]')
    await input.setInputFiles({
      buffer: Buffer.from('{"version":2}'),
      name: 'invalid.json',
      mimeType: 'application/json',
    })
    await expect(page.getByRole('status')).toContainText('형식')
    await expect(button('확인하고 교체')).toHaveCount(0)
    await input.setInputFiles({ buffer: file, name: 'book.json', mimeType: 'application/json' })
    await expect(button('확인하고 교체')).toBeVisible()
    await expect(page.locator('nav')).not.toContainText('찜한 요리1')
    await button('확인하고 교체').click()
    await button('닫기').click()
    await expect(page.locator('nav')).toContainText('찜한 요리1')
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      1,
    )
    expect(errors).toEqual([])
  })
}
test('공유 링크, 다시 추천, 없는 재료와 복구', async ({ page }) => {
  await page.goto('/?r=101')
  await expect(page.getByRole('dialog')).toContainText('된장찌개')
  await page.getByRole('button', { name: '다시 추천' }).click()
  await expect(page.locator('.dish-head h2')).not.toHaveText('된장찌개')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByLabel('재료 검색').fill('시금치, 딸기')
  await page.getByRole('button', { name: '랜덤 추천' }).click()
  await expect(page.locator('.empty')).toBeVisible()
  await page.getByRole('button', { name: '조건 모두 지우기' }).click()
  await expect(page.locator('.recipe-tile')).toHaveCount(24)
})

test('요리책 변경이 다른 탭에 반영되고, 잘못된 로컬 기록은 덮지 않는다', async ({ page, context }) => {
  await page.goto('/')
  const other = await context.newPage()
  await other.goto('/')
  await expect(other.locator('.recipe-tile')).toHaveCount(24)
  await page.getByRole('button', { name: '비빔밥 찜', exact: true }).click()
  await expect(other.getByRole('button', { name: '비빔밥 찜', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await other.close()
  await page.evaluate(() => localStorage.setItem('random-receipy:book:v1', 'old-record'))
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('임시')
  await page.getByRole('button', { name: '비빔밥 찜', exact: true }).click()
  expect(await page.evaluate(() => localStorage.getItem('random-receipy:book:v1'))).toBe('old-record')
})
test('주간 장보기 수량이 바뀌면 체크가 풀리고 식단 삭제는 취소할 수 있다', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/?r=102')
  await page.getByLabel('식단 날짜').fill('2026-12-31')
  await button('식단에 담기').click()
  const rice = page.getByRole('checkbox', { name: /^밥/ })
  await rice.check()
  await button('1. 1. 메뉴 고르기').click()
  await button('비빔밥 자세히 보기').click()
  await button('식단에 담기').click()
  await expect(rice).not.toBeChecked()
  await expect(page.locator('.groceries')).toContainText('4공기')
  await button('다음 주').click()
  await expect(page.locator('.menu')).toHaveCount(0)
  await button('이전 주').click()
  await expect(page.locator('.menu')).toHaveCount(2)
  await page.locator('.delete-meal').last().click()
  await button('취소').click()
  await expect(page.locator('.menu')).toHaveCount(2)
  await page.locator('.delete-meal').last().click()
  await button('식단에서 빼기').click()
  await expect(page.locator('.groceries')).toContainText('2공기')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.shopping')).toBeVisible()
  await expect(page.locator('.masthead')).toBeHidden()
})
