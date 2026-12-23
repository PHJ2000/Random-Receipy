import { describe, expect, it } from 'vitest'
import { blankBook, groceryList, monday, moveMeal, schedule, setStock, verifyBook } from './kitchen'
import { shoppingChanges } from './weekPlan'

const day = '2026-12-31'
const week = monday(day)
const later = '2027-01-04'
const meal = { id: 'soy-egg', servings: 2 }
const other = { id: '102', servings: 3 }

function prepared() {
  const book = setStock(schedule(blankBook(), day, meal), day, '밥', ['1/2'])
  book.checked[week] = ['밥 1 1/2공기']
  return book
}

describe('주간 식단 이동과 교환', () => {
  it('한 주 안에서는 구매 체크와 마지막 보유량, 인원수가 남는다', () => {
    const book = prepared()
    const moved = moveMeal(book, day, '2027-01-02')
    expect(moved.meals).toEqual({ '2027-01-02': meal })
    expect(moved.checked).toBe(book.checked)
    expect(moved.stock).toBe(book.stock)
    expect(book.meals).toEqual({ [day]: meal })
    expect(shoppingChanges(book, moved, week)).toEqual([])
    expect(verifyBook(moved)).toEqual(moved)
  })
  it('다른 주에는 해당 주의 보유량만 쓰며 빠지는 재료와 체크를 알린다', () => {
    const base = prepared()
    const next = moveMeal(base, day, later)
    expect(next.checked).toEqual({})
    expect(next.stock).toBeUndefined()
    expect(shoppingChanges(base, next, week)).toContainEqual({
      name: '밥',
      previous: '1 1/2공기',
      quantity: '',
      unchecked: true,
    })
    expect(shoppingChanges(base, next, later)).toContainEqual(
      expect.objectContaining({
        name: '밥',
        previous: '',
        quantity: '2공기',
      }),
    )
    expect(verifyBook(next)).toEqual(next)
  })
  it('두 메뉴와 인원수를 함께 교환하고 관련 없는 주의 재료는 건드리지 않는다', () => {
    const far = '2027-02-01'
    const book = setStock(schedule(schedule(prepared(), later, other), far, meal), far, '밥', ['1'])
    const moved = moveMeal(book, day, later)
    expect(moved.meals).toEqual({ [day]: other, [later]: meal, [far]: meal })
    expect(groceryList(moved, far)).toEqual(groceryList(book, far))
    expect(verifyBook(moved)).toEqual(moved)
  })
  it('같은 메뉴라도 인원수가 다르면 교환하며 여전히 쓰는 재료는 주별로 보존한다', () => {
    const book = setStock(schedule(prepared(), later, { ...meal, servings: 4 }), later, '밥', ['1'])
    const moved = moveMeal(book, day, later)
    expect(moved.stock).toEqual(book.stock)
    expect(moved.checked).toEqual({})
    expect(moved.meals[day].servings).toBe(4)
    expect(moved.meals[later].servings).toBe(2)
    expect(moveMeal(moved, later, later)).toBe(moved)
  })
  it('빈 출발일과 유효하지 않은 날짜로 이동할 수 없다', () => {
    const book = prepared()
    for (const date of ['', '2026-02-29', '1899-12-31', '2101-01-01']) {
      expect(() => moveMeal(book, day, date)).toThrow()
    }
    expect(() => moveMeal(book, later, day)).toThrow()
    expect(moveMeal(book, day, '2100-12-31').meals['2100-12-31']).toEqual(meal)
  })
})
