import { describe, expect, it } from 'vitest'
import { allRecipes, catalog, collections, byId } from './catalog'
import {
  blankBook,
  dayKey,
  filterRecipes,
  groceryList,
  monday,
  parseIngredients,
  pick,
  scaled,
  schedule,
  shift,
  toggle,
  verifyBook,
  weekOf,
} from './kitchen'

describe('recipe index and matching', () => {
  it('supports all published identifiers and measurements', () => {
    expect(allRecipes.length).toBeGreaterThanOrEqual(24)
    expect(byId.size).toBe(allRecipes.length)
    for (const dish of allRecipes) {
      expect(dish.id).toMatch(/^[\da-z-]+$/)
      expect(dish.instructions.length).toBeGreaterThanOrEqual(3)
      expect(dish.ingredients.every((i) => i.name && i.measure)).toBe(true)
      expect(dish.servings).toBeGreaterThan(0)
      if (dish.origin === '한그릇 키친') expect(dish.nutrition).toBeUndefined()
    }
  })
  it('requires every term and normalizes Korean ingredients', () => {
    const terms = parseIngredients('계란,  김치，달걀, 밥 , ')
    expect(terms).toEqual(['달걀', '김치', '밥'])
    expect(filterRecipes(terms, '전체', 15, undefined, 'examples').map((d) => d.id)).toEqual(['102'])
    expect(filterRecipes(['김치', '대파'], '국·찌개', 0, undefined, 'kitchen').map((d) => d.id)).toEqual(['tofu-stew'])
    expect(filterRecipes(['파'], '전체', 0, undefined, 'kitchen').some((d) => d.id === 'potato')).toBe(false)
    expect(filterRecipes(['양파'], '전체', 0, undefined, 'kitchen').some((d) => d.id === 'potato')).toBe(true)
    expect(filterRecipes(['토마토'], '전체', 10)).toEqual([])
    expect(filterRecipes(['버섯'], '전체', 0, ['101', 'soy-egg'], 'examples').map((d) => d.id)).toEqual(['101'])
  })
  it('isolates the recommendation pool even with old bookmarks and planner entries', () => {
    const ids = ['102', 'soy-egg']
    const old = verifyBook({ ...blankBook(), favorites: ids, pantry: ['대파', '소금'],
      meals: { '2026-12-28': { id: 'soy-egg', servings: 4 } },
    })
    expect(groceryList(old, '2026-12-28').find((i) => i.name === '밥')?.quantity).toBe('4공기')
    expect(filterRecipes([], '전체', 0, ids)).toEqual([])
    expect(filterRecipes([], '전체', 0, ids, 'examples').map((d) => d.id)).toEqual(['102'])
    expect(filterRecipes([], '전체', 0, ids, 'saved').map((d) => d.id)).toEqual(ids)
    expect(filterRecipes([], '전체', 0, undefined, 'saved')).toEqual([])
    const results = filterRecipes([], '전체', 0)
    expect(results).toEqual(catalog)
    for (let i = 0; i < results.length; i++) {
      const chosen = pick(results, undefined, () => i / results.length)
      expect(collections.kitchen).not.toContain(chosen)
      expect(chosen?.id).toBe(results[i].id)
    }
  })
  it('never repeats when other results exist', () => {
    expect(pick(catalog, catalog[0].id, () => 0)?.id).toBe(catalog[1].id)
    expect(pick([catalog[0]], catalog[0].id)).toEqual(catalog[0])
    expect(pick([])).toBeUndefined()
  })
})

describe('planner', () => {
  const day = '2026-12-31'
  it('uses local dates and a Monday boundary even across leap years and New Year', () => {
    expect(dayKey(new Date(2028, 1, 29, 0, 1))).toBe('2028-02-29')
    expect(shift('2028-02-28', 1)).toBe('2028-02-29')
    expect(monday('2027-01-03')).toBe('2026-12-28')
    expect(weekOf(day)[6]).toBe('2027-01-03')
    expect(monday('2027-01-04')).toBe('2027-01-04')
  })
  it('rescales fractions without converting unknown measures', () => {
    expect(scaled('1/2개', 3)).toBe('3/4개')
    expect(scaled('1/4대', 1)).toBe('1/8대')
    expect(scaled('2공기', 5)).toBe('5공기')
    expect(scaled('1.5L', 2)).toBe('1 1/2L')
    expect(scaled('약간', 4)).toBe('약간')
    expect(scaled('1~2쪽', 6)).toBe('1~2쪽')
  })
  it('aggregates same-unit items per week, not units of different sizes', () => {
    const a = schedule(blankBook(), day, { id: '102', servings: 2 })
    const b = schedule(a, '2027-01-01', { id: 'soy-egg', servings: 4 })
    const c = schedule(b, '2027-01-04', { id: 'soy-egg', servings: 8 })
    const list = groceryList(c, day)
    expect(list.find((i) => i.name === '밥')?.quantity).toBe('6공기')
    expect(list.find((i) => i.name === '달걀')?.quantity).toBe('5개')
    expect(list.find((i) => i.name === '간장')?.quantity).toContain('4작은술')
    expect(list.find((i) => i.name === '간장')?.quantity).toContain('1큰술')
    expect(groceryList(c, '2027-01-04').find((i) => i.name === '밥')?.quantity).toBe('8공기')
    expect(b.meals['2027-01-04']).toBeUndefined()
  })
  it('invalidates an old check when the amount changes', () => {
    const book = schedule(blankBook(), day, { id: 'soy-egg', servings: 2 })
    book.checked[monday(day)] = ['밥 2공기']
    book.pantry = ['달걀']
    const list = groceryList(book, day)
    expect(list.find((i) => i.name === '밥')?.done).toBe(true)
    expect(list.find((i) => i.name === '달걀')?.have).toBe(true)
    const next = schedule(book, day, { id: 'soy-egg', servings: 3 })
    expect(next.checked).toEqual({})
    expect(groceryList(schedule(next, day), day)).toEqual([])
    expect(toggle(['밥'], '밥')).toEqual([])
  })
  it('keeps a verified copy and rejects impossible dates, IDs and servings', () => {
    const book = schedule(blankBook(), day, { id: 'tofu', servings: 3 })
    expect(verifyBook(JSON.parse(JSON.stringify(book)))).toEqual(book)
    for (const bad of [
      null,
      { ...book, version: 2 },
      { ...book, pantry: [true] },
      { ...book, favorites: ['unknown'] },
      { ...book, meals: { '2026-02-30': book.meals[day] } },
      { ...book, meals: { [day]: { id: 'tofu', servings: 0 } } },
      { ...book, checked: { unexpected: [] } },
    ]) {
      expect(() => verifyBook(bad)).toThrow()
    }
  })
})
