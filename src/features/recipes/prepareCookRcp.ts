import { buildDetailFromRecord } from './cookRcpRepository'
import { toRecipe } from './utils'

// This module also runs in Vite's Node process. Never pass the source envelope,
// request URL, service key or external image URLs to the client.
export const categories = ['밥·면', '국·찌개', '반찬', '간식'] as const
type Category = (typeof categories)[number]

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function text(value: unknown, limit: number, label: string) {
  if (typeof value !== 'string' || !value.trim() || value.length > limit)
    throw Error(label + ' 값을 확인하세요.')
  return value.trim()
}
function sequence(value: unknown) {
  const id = text(value, 20, 'RCP_SEQ')
  if (!/^\d+$/.test(id)) throw Error('RCP_SEQ에는 숫자만 사용하세요.')
  return id
}
function integer(value: unknown, limit: number, label: string) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > limit)
    throw Error(label + ' 값을 확인하세요.')
  return value
}

export function prepareCookRcp(input: unknown, review: unknown) {
  if (!record(input) || !record(input.COOKRCP01) || !Array.isArray(input.COOKRCP01.row))
    throw Error('COOKRCP01.row 배열이 필요합니다.')
  if (!record(review) || !Array.isArray(review.recipes) || !review.recipes.length)
    throw Error('검토한 메뉴 목록이 비어 있습니다.')
  const date = text(review.retrievedOn, 10, '자료 기준일')
  const stamp = Date.parse(date)
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(stamp) ||
      new Date(stamp).toISOString().slice(0, 10) !== date)
    throw Error('자료 기준일은 YYYY-MM-DD 형식으로 입력하세요.')

  const rows = new Map<string, Record<string, unknown>>()
  for (const item of input.COOKRCP01.row) {
    if (!record(item)) throw Error('COOKRCP01 행을 읽을 수 없습니다.')
    const id = sequence(item.RCP_SEQ)
    if (rows.has(id)) throw Error('중복된 RCP_SEQ ' + id)
    rows.set(id, item)
  }
  const included = new Set<string>()
  return review.recipes.map((entry, index) => {
    if (!record(entry)) throw Error('검토 목록의 ' + (index + 1) + '번 행을 확인하세요.')
    const seq = sequence(entry.seq)
    const row = rows.get(seq)
    if (!row || included.has(seq)) throw Error('검토 목록에 중복되거나 원문에 없는 번호 ' + seq)
    included.add(seq)
    const name = text(row.RCP_NM, 120, seq + ' 요리 이름')
    if (entry.name !== name) throw Error(seq + ' 원문과 검토한 요리 이름이 다릅니다.')
    const category = categories.find((c) => c === entry.category)
    if (!category) throw Error(seq + ' 분류를 확인하세요.')

    const data: Record<string, string> & { RCP_SEQ: string; RCP_NM: string; RCP_PARTS_DTLS: string } = {
      RCP_SEQ: 'cookrcp-' + seq,
      RCP_NM: name,
      RCP_PARTS_DTLS: text(row.RCP_PARTS_DTLS, 10000, seq + ' 재료표'),
    }
    for (const key of Object.keys(row)) {
      if (/^(MANUAL(0[1-9]|1[0-9]|20)|RCP_NA_TIP|INFO_(WGT|ENG|CAR|PRO|FAT|NA))$/.test(key)) {
        const value = row[key]
        if (value == null || (typeof value === 'string' && !value.trim())) continue
        data[key] = text(value, 3000, seq + ' ' + key)
      }
    }
    const recipe = toRecipe(buildDetailFromRecord(data))
    if (!recipe.ingredients.length || !recipe.instructions.length)
      throw Error(seq + ' 재료 또는 조리 단계가 없습니다.')
    return {
      ...recipe, category: category as Category, origin: 'COOKRCP01' as const,
      minutes: entry.minutes == null ? undefined : integer(entry.minutes, 1440, seq + ' 조리 시간'),
      servings: integer(entry.servings, 8, seq + ' 기준 인원'),
      art: category === '국·찌개' ? 'stew' : category === '밥·면' ? 'rice' : 'veg',
      sourceNote: '식품의약품안전처 · 식품안전나라 · 자료 기준일 ' + date + ' · 번호 ' + seq,
    }
  })
}
