import { describe, expect, it } from 'vitest'
import { byId, collections } from './catalog'
import {
  alternatives,
  findRecipes,
  initialSearch,
  pageSize,
  searchReducer,
  sourceCategories,
  suggestedIngredients,
} from './search'

describe('검색 조건과 추천 범위', () => {
  it('입력만으로는 목록을 교체하지 않고 제출할 때 재료를 정규화한다', () => {
    const start = initialSearch('김치', 'examples')
    const typing = searchReducer(start, { type: 'type', text: '계란, 밥, 달걀' })
    expect(typing.terms).toBe(start.terms)
    expect(findRecipes(typing)).toEqual(findRecipes(start))
    const submitted = searchReducer(typing, { type: 'search', text: typing.text })
    expect(submitted.terms).toEqual(['달걀', '밥'])
    expect(findRecipes(submitted).map((dish) => dish.id)).toContain('102')
  })

  it('자료 변경은 입력한 재료와 조리 시간을 유지하고 이전 분류와 페이지를 지운다', () => {
    const initial = { ...initialSearch('김치, 대파', 'examples'), max: 30, category: '밥·면' as const }
    const next = searchReducer(initial, { type: 'more' })
    expect(next.limit).toBe(pageSize * 2)
    const source = searchReducer(next, { type: 'source', collection: 'kitchen' })
    expect(source.limit).toBe(pageSize)
    expect(source.category).toBe('전체')
    expect(source.max).toBe(30)
    expect(findRecipes(source).every((item) => item.origin === '한그릇 키친')).toBe(true)
    expect(searchReducer(source, { type: 'clear' })).toEqual(initialSearch('', 'kitchen'))
    expect(searchReducer(source, { type: 'navigate' })).toEqual(initialSearch())
  })

  it('분류와 시간 변경은 더 보기 범위를 초기화한다', () => {
    const more = searchReducer(initialSearch(), { type: 'more' })
    expect(searchReducer(more, { type: 'category', value: '반찬' }).limit).toBe(pageSize)
    expect(searchReducer(more, { type: 'time', minutes: 20 }).limit).toBe(pageSize)
    expect(sourceCategories('examples')).toEqual(expect.arrayContaining(['밥·면', '국·찌개']))
    expect(new Set(suggestedIngredients(collections.examples)).size).toBe(6)
  })

  it('빈 찜 목록과 외부 공유 링크에서 추천 자료를 자동으로 섞지 않는다', () => {
    const initial = initialSearch()
    expect(findRecipes(initial, [])).toEqual([])
    const examples = findRecipes(initial, ['101', '102', 'soy-egg'])
    expect(alternatives(examples, byId.get('102')!).map((dish) => dish.id)).toEqual(['101'])
    expect(alternatives(examples, byId.get('soy-egg')!)).toEqual([])
    expect(alternatives(findRecipes(initial), byId.get('soy-egg')!)).toEqual([])
  })
})
