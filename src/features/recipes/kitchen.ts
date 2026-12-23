import { allRecipes, byId, collections, ingredientNames, type Collection } from './catalog'
import type { Category, Dish } from './types'

export type Meal = { id: string; servings: number }
export type Book = {
  version: 1
  favorites: string[]
  pantry: string[]
  meals: Record<string, Meal>
  checked: Record<string, string[]>
}

export const blankBook = (): Book => ({ version: 1, favorites: [], pantry: [], meals: {}, checked: {} })

const aliases = new Map([
  ['계란', '달걀'],
  ['계란후라이', '달걀'],
  ['쌀밥', '밥'],
  ['파', '대파'],
  ['참치캔', '참치통조림'],
  ['모짜렐라', '모차렐라'],
  ['모짜렐라치즈', '모차렐라치즈'],
  ['옥수수캔', '옥수수통조림'],
  ['올리브오일', '올리브유'],
  ['고추가루', '고춧가루'],
  ['마요', '마요네즈'],
  ['스파게티면', '스파게티'],
])
function key(value: string) {
  const word = value.normalize('NFC').toLowerCase().replace(/\s+/gu, '')
  return aliases.get(word) ?? word
}

export function parseIngredients(text: string) {
  const distinct = new Map<string, string>()
  for (const value of text.split(/[,，、;\n]+/u)) {
    const name = value.trim().replace(/\s+/gu, ' ')
    if (name) distinct.set(key(name), name)
  }
  return [...distinct.values()]
}

export function filterRecipes(
  words: string[],
  category: Category | '전체',
  maxMinutes: number,
  only?: string[],
  collection: Collection | 'saved' = 'cookrcp',
) {
  const fields = words.map(key)
  const ids = only && new Set(only)
  const pool = collection === 'saved' ? (ids ? allRecipes : []) : collections[collection]
  return pool.filter((dish) => {
    if (ids && !ids.has(dish.id)) return false
    if (category !== '전체' && dish.category !== category) return false
    if (maxMinutes && (dish.minutes ?? Infinity) > maxMinutes) return false
    return fields.every((field) =>
      dish.ingredients.some((ingredient) => key(ingredient.name).includes(field)),
    )
  })
}

export function pick(list: Dish[], current?: string, random = Math.random) {
  const candidates = list.length > 1 ? list.filter((d) => d.id !== current) : list
  return candidates[Math.floor(random() * candidates.length)] as Dish | undefined
}

// Parse only a single, unambiguous quantity. Never infer grams from cups.
function amount(measure = '') {
  const match = /^(\d+(?:\.\d+)?)(?:\/(\d+))?([^\d\s./~-]+)$/u.exec(measure)
  if (!match || match[2] === '0') return null
  const count = Number(match[1]) / Number(match[2] ?? 1)
  return Number.isFinite(count) && count > 0 ? { count, unit: match[3] } : null
}

function printCount(count: number) {
  if (Number.isInteger(count)) return String(count)
  for (const denominator of [2, 3, 4, 6, 8, 12, 16]) {
    const n = count * denominator
    if (Math.abs(n - Math.round(n)) < 1e-8) {
      const whole = Math.floor(count)
      return (whole ? whole + ' ' : '') + (Math.round(n) % denominator) + '/' + denominator
    }
  }
  return String(Number(count.toFixed(3)))
}

export function scaled(measure: string | undefined, servings: number, base = 2) {
  const value = amount(measure)
  return value ? printCount((value.count * servings) / base) + value.unit : measure || '분량 확인'
}

export function dayKey(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
}
export function validDay(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const stamp = Date.parse(s + 'T00:00:00Z')
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === s
}
export function shift(day: string, days: number) {
  const d = new Date(day + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
export function monday(day: string) {
  return shift(day, -((new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7))
}
export function weekOf(start: string) {
  const first = monday(start)
  return Array.from({ length: 7 }, (_, i) => shift(first, i))
}
export function shortDate(day: string) {
  return Number(day.slice(5, 7)) + '. ' + Number(day.slice(8, 10)) + '.'
}
export const weekdays = ['월', '화', '수', '목', '금', '토', '일']

export function groceryList(book: Book, start: string) {
  const groups = new Map<string, Map<string, number | null>>()
  for (const day of weekOf(start)) {
    const item = book.meals[day]
    if (!item) continue
    const dish = byId.get(item.id)
    if (!dish) continue
    for (const { name, measure } of dish.ingredients) {
      const units = groups.get(name) ?? new Map<string, number | null>()
      const value = amount(measure)
      if (value)
        units.set(value.unit, (units.get(value.unit) ?? 0) + (value.count * item.servings) / dish.servings)
      else units.set(measure || '분량 확인', null)
      groups.set(name, units)
    }
  }
  const checks = book.checked[monday(start)] ?? []
  return [...groups.entries()]
    .map(([name, units]) => {
      const quantity = [...units.entries()]
        .sort(([a], [b]) => a.localeCompare(b, 'ko'))
        .map(([unit, n]) => (n === null ? unit : printCount(n) + unit))
        .join(' + ')
      const id = name + ' ' + quantity
      return { id, name, quantity, have: book.pantry.includes(name), done: checks.includes(id) }
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'ko'))
}

export function toggle(list: string[], value: string) {
  return list.includes(value) ? list.filter((i) => i !== value) : [...list, value]
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function strings(value: unknown, valid: (s: string) => boolean) {
  if (!Array.isArray(value) || value.length > 500 || !value.every((v) => typeof v === 'string' && valid(v)))
    throw Error('저장 목록을 읽을 수 없어요.')
  return [...new Set(value)] as string[]
}
export function verifyBook(value: unknown): Book {
  if (!object(value) || value.version !== 1 || !object(value.meals) || !object(value.checked))
    throw Error('한그릇 백업 형식을 확인해 주세요.')
  const book = blankBook()
  book.favorites = strings(value.favorites, (id) => byId.has(id))
  book.pantry = strings(value.pantry, (s) => ingredientNames.includes(s))
  for (const [day, meal] of Object.entries(value.meals)) {
    if (
      !validDay(day) ||
      day < '1900-01-01' ||
      day > '2100-12-31' ||
      !object(meal) ||
      typeof meal.id !== 'string' ||
      !byId.has(meal.id) ||
      typeof meal.servings !== 'number' ||
      !Number.isInteger(meal.servings) ||
      meal.servings < 1 ||
      meal.servings > 8
    )
      throw Error('알 수 없는 메뉴나 날짜, 인원수가 있어요.')
    book.meals[day] = { id: meal.id, servings: meal.servings }
  }
  for (const [day, items] of Object.entries(value.checked)) {
    if (!validDay(day) || day < '1900-01-01' || day > '2100-12-31' || monday(day) !== day)
      throw Error('장보기 날짜를 확인해 주세요.')
    book.checked[day] = strings(items, (s) => s.length > 0 && s.length < 120)
  }
  return book
}

export function schedule(book: Book, day: string, meal?: Meal): Book {
  const week = monday(day)
  const next = { ...book, meals: { ...book.meals }, checked: { ...book.checked } }
  if (meal) next.meals[day] = meal
  else delete next.meals[day]
  const active = groceryList(next, day)
    .filter((i) => i.done)
    .map((i) => i.id)
  if (active.length) next.checked[week] = active
  else delete next.checked[week]
  return next
}
