import { filterRecipes, groceryList, pick, schedule, weekOf, type Book } from './kitchen'
import type { Dish } from './types'

export type MenuSource = 'cookrcp' | 'kitchen' | 'saved'
export type Suggestions = Partial<Record<string, Dish>>

export function openDates(book: Book, start: string) {
  return weekOf(start).filter((day) => !book.meals[day] && day <= '2100-12-31')
}

export function menuPool(book: Book, start: string, source: MenuSource, minutes: number, pantry = '') {
  const existing = new Set(weekOf(start).map((day) => book.meals[day]?.id))
  const saved = source === 'saved' ? book.favorites : undefined
  return filterRecipes([], '전체', minutes, saved, source).filter(
    (dish) => !existing.has(dish.id) && (!pantry || dish.ingredients.some((item) => item.name === pantry)),
  )
}

// Keep accepted choices stable while the user adds or removes a date.
// A single reroll may only take a recipe that no other day needs.
export function suggestMenus(
  days: string[],
  pool: Dish[],
  previous: Suggestions = {},
  reroll?: string,
  random = Math.random,
): Suggestions {
  const result: Suggestions = {}
  const remaining = new Map(pool.map((item) => [item.id, item]))
  for (const day of days) {
    const dish = previous[day]
    if (day !== reroll && dish && remaining.has(dish.id)) {
      result[day] = dish
      remaining.delete(dish.id)
    }
  }
  for (const day of days) {
    if (result[day]) continue
    const next = pick([...remaining.values()], day === reroll ? previous[day]?.id : undefined, random)
    if (!next) break
    result[day] = next
    remaining.delete(next.id)
  }
  return result
}

export function previewWeek(book: Book, start: string, dishes: Suggestions, servings: number) {
  let next = book
  let count = 0
  for (const day of openDates(book, start)) {
    const dish = dishes[day]
    if (!dish) continue
    next = schedule(next, day, { id: dish.id, servings })
    count++
  }
  return { count, next, changes: shoppingChanges(book, next, start) }
}

export function shoppingChanges(book: Book, next: Book, start: string) {
  const rows = (source: Book) => new Map(groceryList(source, start).map((item) => [item.name, item]))
  const before = rows(book)
  const after = rows(next)
  const names = new Set([...before.keys(), ...after.keys()])
  return [...names]
    .sort((a, b) => a.localeCompare(b, 'ko'))
    .flatMap((name) => {
      const last = before.get(name)
      const current = after.get(name)
      const previous = last && !last.have ? last.quantity : ''
      const quantity = current && !current.have ? current.quantity : ''
      const unchecked = last?.done && !current?.done
      return previous === quantity && !unchecked ? [] : [{ name, previous, quantity, unchecked }]
    })
}
