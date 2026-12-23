import type { MealDetailRaw, MealSummary } from './types'

export type CookRcpRecord = {
  RCP_SEQ: string
  RCP_NM: string
  RCP_PARTS_DTLS?: string | null
  [key: string]: string | null | undefined
}

const MANUAL_KEYS = Array.from({ length: 20 }, (_, index) => `MANUAL${String(index + 1).padStart(2, '0')}`)

function normalizeWhitespace(value: string | null | undefined): string {
  if (!value) return ''
  return value.replace(/\s+/g, ' ').trim()
}

function extractManualSteps(recipe: CookRcpRecord, keepNumbers: boolean): string[] {
  return MANUAL_KEYS.map((key) => recipe[key])
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .map((step) => keepNumbers ? step : step.replace(/^\d+\.\s*/, ''))
    .filter(Boolean)
}

function splitIngredientTokens(recipe: CookRcpRecord): string[] {
  const parts = recipe.RCP_PARTS_DTLS ?? ''
  return parts
    .split(/\r?\n+/)
    .map((line) => line.replace(/^\s*\[\d+\s*인분\]\s*/, '').split(/[:：]/).at(-1)?.trim() ?? '')
    .filter((line, i, lines) => {
      if (i + 1 === lines.length || isMeasureCandidate(line)) return true
      const title = recipe.RCP_NM.replace(/\s/g, '')
      const heading = line.replace(/\s/g, '')
      return heading !== '고명' && heading !== title &&
        !(heading.length >= 3 && title.endsWith(heading) && isMeasureCandidate(lines[i + 1]))
    })
    .flatMap((line) => line.split(/[;,·]/))
    .map((item) => item.trim())
    .filter(Boolean)
}

function isMeasureCandidate(value: string): boolean {
  if (!value) return false
  if (/\d/.test(value)) return true
  return /약간|적당|기호|소량/.test(value)
}

function tokenizeIngredient(value: string): { name: string; measure?: string } {
  const trimmed = normalizeWhitespace(value)
  if (!trimmed) return { name: '' }

  // 괄호 속 개수, 크기와 가정용 계량은 합산하지 않는다.
  const metric = /^(.+?)\s+(\d+(?:\.\d+)?)\s*(mg|kg|g|ml|L)\s*(?:\([^()]*\))?$/i.exec(trimmed)
  if (metric) return {
    name: metric[1].trim(),
    measure: metric[2] + (metric[3].toLowerCase() === 'l' ? 'L' : metric[3].toLowerCase()),
  }
  const lastSpace = trimmed.lastIndexOf(' ')
  if (lastSpace > 0) {
    const name = trimmed.slice(0, lastSpace).trim()
    const measure = trimmed.slice(lastSpace + 1).trim()
    if (isMeasureCandidate(measure)) {
      return { name, measure }
    }
  }

  return { name: trimmed }
}

export function buildSummary(recipe: CookRcpRecord): MealSummary {
  return {
    idMeal: recipe.RCP_SEQ,
    strMeal: recipe.RCP_NM,
    strMealThumb: recipe.ATT_FILE_NO_MAIN || recipe.ATT_FILE_NO_MK || '',
  }
}

export function buildDetailFromRecord(recipe: CookRcpRecord, { keepStepNumbers = false } = {}): MealDetailRaw {
  const detail: MealDetailRaw = {
    ...buildSummary(recipe),
    strInstructions: extractManualSteps(recipe, keepStepNumbers).join('\n'),
    strSource: null,
    strYoutube: null,
  }

  const tokens = splitIngredientTokens(recipe)
  tokens.forEach((token, index) => {
    const key = index + 1
    const { name, measure } = tokenizeIngredient(token)
    detail[`strIngredient${key}`] = name
    if (measure) {
      detail[`strMeasure${key}`] = measure
    }
  })

  const tip = normalizeWhitespace(recipe.RCP_NA_TIP)
  if (tip) {
    detail.strTip = tip
  }

  const nutritionKeys: Array<keyof CookRcpRecord> = ['INFO_ENG', 'INFO_CAR', 'INFO_PRO', 'INFO_FAT', 'INFO_NA', 'INFO_WGT']
  nutritionKeys.forEach((key) => {
    const value = recipe[key]
    if (typeof value === 'string' && value.trim()) {
      detail[key] = value
    }
  })

  return detail
}

export function recipeIncludesAllIngredients(recipe: CookRcpRecord, ingredients: string[]): boolean {
  if (ingredients.length === 0) return true
  const lowerTokens = splitIngredientTokens(recipe).map((token) => token.toLowerCase())
  return ingredients.every((ingredient) =>
    lowerTokens.some((token) => token.includes(ingredient.toLowerCase())),
  )
}


export function uniqueIngredients(ingredients: string[]): string[] {
  return Array.from(new Set(ingredients.map((item) => item.trim()).filter(Boolean)))
}
