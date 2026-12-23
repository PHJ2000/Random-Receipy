export type MealSummary = {
  idMeal: string
  strMeal: string
  strMealThumb: string
}

export type FilterResponse = {
  meals: MealSummary[] | null
}

export type MealDetailRaw = {
  idMeal: string
  strMeal: string
  strMealThumb: string
  strInstructions: string
  strSource: string | null
  strYoutube: string | null
  strTip?: string | null
  [key: string]: string | null | undefined
}

export type Ingredient = {
  name: string
  measure?: string
}

export type NutritionInfo = {
  weight?: number
  calories?: number
  carbohydrate?: number
  protein?: number
  fat?: number
  sodium?: number
}

export type Recipe = {
  id: string
  title: string
  thumb: string
  instructions: string[]
  ingredients: Ingredient[]
  sourceUrl?: string
  youtubeUrl?: string
  tip?: string
  nutrition?: NutritionInfo
}

export const categories = ['밥·면', '국·찌개', '반찬', '간식'] as const
export type Category = (typeof categories)[number]
export type Dish = Recipe & {
  category: Category
  minutes?: number
  servings: number
  origin: 'COOKRCP01 형식 예시' | '한그릇 키친' | 'COOKRCP01'
  sourceNote?: string
  servingNote?: string
  art: string
}
