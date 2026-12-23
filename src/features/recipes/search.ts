import { collections, type Collection } from './catalog'
import { categories, type Category, type Dish } from './types'
import { filterRecipes, parseIngredients } from './kitchen'

export const pageSize = 24
type CategoryFilter = Category | '전체'

export function initialSearch(text = '', collection: Collection = 'cookrcp') {
  return {
    collection,
    text,
    terms: parseIngredients(text),
    category: '전체' as CategoryFilter,
    max: 0,
    limit: pageSize,
  }
}

export type SearchState = ReturnType<typeof initialSearch>
export type SearchAction =
  | { type: 'type' | 'search'; text: string }
  | { type: 'source'; collection: Collection }
  | { type: 'category'; value: CategoryFilter }
  | { type: 'time'; minutes: number }
  | { type: 'draw' | 'clear' | 'navigate' | 'more' }

export function searchReducer(state: SearchState, action: SearchAction): SearchState {
  switch (action.type) {
    case 'type':
      // Keep the displayed list stable during keyboard and IME composition.
      return { ...state, text: action.text }
    case 'draw':
      return { ...state, terms: parseIngredients(state.text) }
    case 'search':
      return { ...state, text: action.text, terms: parseIngredients(action.text), limit: pageSize }
    case 'source':
      if (action.collection === state.collection) return state
      return { ...initialSearch(state.text, action.collection), max: state.max }
    case 'category':
      return { ...state, category: action.value, limit: pageSize }
    case 'time':
      return { ...state, max: action.minutes, limit: pageSize }
    case 'clear':
      return initialSearch('', state.collection)
    case 'navigate':
      return initialSearch()
    case 'more':
      return { ...state, limit: state.limit + pageSize }
  }
}

export function findRecipes(
  { terms, category, max, collection }: Pick<SearchState, 'terms' | 'category' | 'max' | 'collection'>,
  favorites?: string[],
) {
  return filterRecipes(terms, category, max, favorites, favorites ? 'saved' : collection)
}

export function alternatives(matches: Dish[], current: Dish) {
  // A shared link may point outside this tab, and saved dishes can mix sources.
  if (!matches.some((dish) => dish.id === current.id)) return []
  return matches.filter((dish) => dish.origin === current.origin && dish.id !== current.id)
}

export function sourceCategories(collection: Collection) {
  const found = new Set(collections[collection].map((dish) => dish.category))
  return categories.filter((category) => found.has(category))
}

export function suggestedIngredients(dishes: Dish[]) {
  const names = dishes.flatMap((dish) => dish.ingredients.map((ingredient) => ingredient.name))
  const common = ['달걀', '김치', '두부', '밥', '새우', '사과', '부추', '양파']
  return [...new Set([...common.filter((n) => names.some((x) => x.includes(n))), ...names])].slice(0, 6)
}
