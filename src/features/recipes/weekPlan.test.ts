import { expect, it } from 'vitest'
import { blankBook, groceryList, schedule, setStock, verifyBook } from './kitchen'
import { menuPool, openDates, previewWeek, suggestMenus } from './weekPlan'
import { byId } from './catalog'

const week = '2026-12-28'
const egg = byId.get('cookrcp-28')!
const monday = schedule(blankBook(), week, { id: egg.id, servings: 2 })
const dates = openDates(monday, week)
const pool = menuPool(monday, week, 'cookrcp', 0)

it('keeps filled days, never repeats a dish, and reports fewer choices than dates', () => {
  expect(dates).toHaveLength(6)
  const dishes = suggestMenus(dates, pool)
  expect(Object.keys(dishes)).toHaveLength(4)
  expect(Object.values(dishes)).not.toContain(egg)
  expect(new Set(Object.values(dishes)).size).toBe(4)
  const preview = previewWeek(monday, week, { ...dishes, [week]: pool[0], '2027-01-05': pool[1] }, 8)
  expect(preview.count).toBe(4)
  expect(preview.next.meals[week]).toEqual(monday.meals[week])
  expect(preview.next.meals['2027-01-05']).toBeUndefined()
  expect(preview.next.meals[dates[0]].servings).toBe(8)
  expect(verifyBook(preview.next)).toEqual(preview.next)
})

it('isolates saved dishes, collections, cooking time, other weeks and the calendar boundary', () => {
  expect(menuPool(monday, week, 'saved', 0)).toEqual([])
  const kitchenEgg = menuPool(monday, week, 'kitchen', 0, '달걀')
  expect(kitchenEgg.length).toBeGreaterThan(0)
  expect(kitchenEgg.every((dish) => dish.ingredients.some((ing) => ing.name === '달걀'))).toBe(true)
  expect(menuPool(monday, week, 'cookrcp', 0, '달걀')).toEqual([])
  const favorites = [egg.id, 'soy-egg', '102']
  const saved = { ...monday, favorites }
  expect(
    menuPool(saved, week, 'saved', 0)
      .map((d) => d.id)
      .sort(),
  ).toEqual(['102', 'soy-egg'])
  expect(menuPool(saved, '2027-01-04', 'saved', 0)).toHaveLength(3)
  const quick = menuPool(saved, week, 'kitchen', 15)
  expect(quick.length).toBeGreaterThan(0)
  expect(quick.every((d) => d.origin === '한그릇 키친' && d.minutes! <= 15)).toBe(true)
  expect(openDates(saved, '2100-12-31').at(-1)).toBe('2100-12-31')
})

it('rerolls one day and preserves other days while selecting dates', () => {
  const days = dates.slice(0, 2)
  const first = suggestMenus(days, pool, {}, undefined, () => 0)
  const second = suggestMenus(days, pool, first, days[0], () => 0)
  expect(second[days[0]]).not.toBe(first[days[0]])
  expect(second[days[1]]).toBe(first[days[1]])
  const removed = suggestMenus([days[1]], pool, second)
  expect(removed).toEqual({ [days[1]]: first[days[1]] })
  const last = suggestMenus(dates, pool, second)
  expect(last[days[0]]).toBe(second[days[0]])
  expect(last[days[1]]).toBe(second[days[1]])
})

it('previews changed purchases with partial stock without changing the backup or checked quantities', () => {
  const book = setStock(monday, week, '연두부', ['25'])
  const active = groceryList(book, week).find((i) => i.name === '연두부')!
  book.checked[week] = [active.id]
  const original = structuredClone(book)
  const plan = previewWeek(book, week, { [dates[0]]: egg }, 1)
  expect(plan.changes.find((i) => i.name === '연두부')).toEqual({
    name: '연두부',
    previous: '125g',
    quantity: '200g',
    unchecked: true,
  })
  expect(book).toEqual(original)
  expect(plan.next.stock).toEqual(original.stock)
  expect(plan.next.checked[week]).toBeUndefined()
  expect(verifyBook(plan.next)).toEqual(plan.next)
})
