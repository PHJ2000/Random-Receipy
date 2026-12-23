import dataset from './data/cookRcpDataset.json'
import type { MealDetailRaw, MealSummary } from './types'

import { buildDetailFromRecord, buildSummary, recipeIncludesAllIngredients, uniqueIngredients, type CookRcpRecord } from './cookRcpRecord'

const RECIPES: CookRcpRecord[] = dataset
const RECIPE_INDEX = new Map<string, CookRcpRecord>(RECIPES.map((recipe) => [recipe.RCP_SEQ, recipe]))

export function listCookRcpSummaries(): MealSummary[] {
  return RECIPES.map(buildSummary)
}

export async function searchCookRcpByIngredients(
  ingredients: string[],
  signal?: AbortSignal,
): Promise<MealDetailRaw[]> {
  if (signal?.aborted) {
    throw new DOMException('The operation was aborted.', 'AbortError')
  }

  const unique = uniqueIngredients(ingredients)
  const records = unique.length === 0 ? RECIPES : RECIPES.filter((recipe) => recipeIncludesAllIngredients(recipe, unique))

  if (signal?.aborted) {
    throw new DOMException('The operation was aborted.', 'AbortError')
  }

  return records.map((recipe) => buildDetailFromRecord(recipe))
}

export function getCookRcpDetailById(id: string): MealDetailRaw | null {
  const record = RECIPE_INDEX.get(id)
  if (!record) return null
  return buildDetailFromRecord(record)
}
