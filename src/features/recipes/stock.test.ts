import { describe, expect, it } from 'vitest'
import {
  blankBook,
  groceryList,
  monday,
  remaining,
  schedule,
  setStock,
  stockCount,
  verifyBook,
  type Book,
} from './kitchen'

const day = '2026-12-31'
const week = monday(day)
const meal = { id: 'soy-egg', servings: 2 }
const dish = () => schedule(blankBook(), day, meal)
const find = (book: Book, name = '밥') => groceryList(book, day).find((i) => i.name === name)!

describe('주간 재료 분량', () => {
  it('다른 주의 같은 메뉴와 모든 주의 보유 목록은 유지한다', () => {
    const both = schedule(dish(), '2027-01-04', meal)
    both.pantry = ['달걀']
    both.checked[week] = ['밥 2공기']
    const adjusted = setStock(both, day, '밥', ['1/2'])
    expect(find(adjusted).quantity).toBe('1 1/2공기')
    expect(find(adjusted).done).toBe(false)
    expect(find(adjusted, '달걀').have).toBe(true)
    expect(find(adjusted).uses[0].quantity).toBe('2공기')
    expect(groceryList(adjusted, '2027-01-04').find((i) => i.name === '밥')?.quantity).toBe('2공기')
    expect(find(both).done).toBe(true)
    expect(both.stock).toBeUndefined()
    expect(verifyBook(JSON.parse(JSON.stringify(adjusted)))).toEqual(adjusted)
  })
  it('단위가 다른 재료는 따로 빼고 초과량은 다른 단위에 쓰지 않는다', () => {
    const both = schedule(dish(), '2027-01-01', { id: '102', servings: 2 })
    const item = find(both, '간장')
    expect(item.parts).toHaveLength(2)
    expect(item.uses).toHaveLength(2)
    const values = item.parts.map((p) => (p.unit === '큰술' ? '50' : '0.5'))
    expect(remaining(item, values)).toBe('1 1/2작은술')
    const saved = setStock(both, day, item.name, values)
    expect(find(saved, '간장').quantity).toBe('1 1/2작은술')
    const smaller = schedule(saved, '2027-01-01')
    expect(smaller.stock?.[week]).toEqual([{ name: '간장', unit: '작은술', value: '0.5' }])
  })
  it('충분한 양은 목록에서 빠지고, 인원이 늘면 부족분이 돌아오며 마지막 메뉴를 빼면 분량도 지운다', () => {
    const enough = setStock(dish(), day, '밥', ['2.5'])
    expect(find(enough).have).toBe(true)
    expect(find(enough).quantity).toBe('')
    const more = schedule(enough, day, { ...meal, servings: 3 })
    expect(find(more).quantity).toBe('1/2공기')
    expect(setStock(more, day, '밥', ['0.00']).stock).toBeUndefined()
    expect(schedule(more, day).stock).toBeUndefined()
  })
  it('잘못된 백업과 음수, 분모 0, 과도한 소수를 거절한다', () => {
    const before = dish()
    const saved = setStock(before, day, '밥', ['1'])
    const item = saved.stock![week][0]
    for (const raw of ['-1', '0/0', '1/0', '9999999', '1.5678', '1e2', '2공기', 'NaN', '1/1000']) {
      expect(stockCount(raw)).toBeNull()
      expect(() => setStock(before, day, '밥', [raw])).toThrow()
    }
    for (const stock of [
      false,
      { bad: [item] },
      { [day]: [item] },
      { [week]: [item, item] },
      { [week]: [{ ...item, value: 5 }] },
      { [week]: [{ ...item, unit: 'ml' }] },
      { [week]: [{ ...item, name: '알 수 없음' }] },
    ]) {
      expect(() => verifyBook({ ...saved, stock })).toThrow()
    }
    expect(verifyBook(before)).toEqual(before)
  })
})
