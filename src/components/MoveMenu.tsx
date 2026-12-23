import { useState } from 'react'
import { byId } from '@/features/recipes/catalog'
import { monday, moveMeal, shift, validDay, weekOf, type Book, type Meal } from '@/features/recipes/kitchen'
import { useKitchen } from '@/features/recipes/store'
import { shoppingChanges } from '@/features/recipes/weekPlan'
import { Dialog } from './Dialog'
import { ShoppingChanges } from './ShoppingChanges'

type Props = {
  start: string
  close: () => void
  apply: (next: Book, message: string, destination: string) => void
}
function label(meal: Meal) {
  return byId.get(meal.id)?.title + ' · ' + meal.servings + '인분'
}

export function MoveMenu({ start, close, apply }: Props) {
  const book = useKitchen((s) => s.book)
  const [base] = useState(book)
  const week = weekOf(start)
  const days = week.filter((day) => base.meals[day])
  const [from, setFrom] = useState(days[0])
  const [to, setTo] = useState(() => week.find((day) => !base.meals[day] && day <= '2100-12-31') ?? '')
  const stale = book !== base
  const valid = validDay(to) && to >= '1900-01-01' && to <= '2100-12-31'
  const next = valid ? moveMeal(base, from, to) : base
  const occupied = valid && base.meals[to]
  const changed = base !== next
  const other = valid ? monday(to) : start
  const summary = occupied ? from + '와 ' + to + ' 메뉴를 교환했어요.' : to + '로 옮겼어요.'

  return (
    <Dialog title="날짜 이동·교환" close={close}>
      <div className="move-menu dialog-copy">
        <label>
          옮길 식단
          <select value={from} onChange={(e) => setFrom(e.target.value)}>
            {days.map((day) => (
              <option key={day} value={day}>
                {day} · {label(base.meals[day])}
              </option>
            ))}
          </select>
        </label>
        <label>
          옮길 날짜
          <input
            type="date"
            min="1900-01-01"
            max="2100-12-31"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <div className="tools">
          {[-7, 7].map((delta) => {
            const day = shift(from, delta)
            return (
              <button
                key={delta}
                disabled={day < '1900-01-01' || day > '2100-12-31'}
                onClick={() => setTo(day)}
              >
                {delta < 0 ? '지난주' : '다음 주'} 같은 요일
              </button>
            )
          })}
        </div>
        {stale ? (
          <p role="alert">다른 창에서 식단이나 재료가 바뀌었어요. 닫고 다시 선택해 주세요.</p>
        ) : !changed ? (
          <p role="status">
            {!valid
              ? '옮길 날짜를 선택하세요.'
              : from === to
                ? '다른 날짜를 골라 주세요.'
                : '두 날의 메뉴와 인원수가 같아요.'}
          </p>
        ) : (
          <>
            <div className="move-preview" role="status">
              <h2>{occupied ? '두 날의 메뉴를 맞바꿔요' : '빈 날로 옮겨요'}</h2>
              <p>
                <strong>{from}</strong> {occupied ? label(occupied) : '빈 날'}
              </p>
              <p>
                <strong>{to}</strong> {label(base.meals[from])}
              </p>
            </div>
            {other === start ? (
              <p>같은 주 안에서 옮기면 보유량과 구매 체크가 그대로 유지돼요.</p>
            ) : (
              <>
                <p>보유량과 구매 체크는 다른 주로 옮겨지지 않아요. 두 주의 장보기 변경을 확인하세요.</p>
                {[start, other].map((day) => {
                  const dropped = base.stock?.[day]?.filter(
                    (stock) =>
                      !next.stock?.[day]?.some(
                        (item) => item.name === stock.name && item.unit === stock.unit,
                      ),
                  )
                  return (
                    <section className="suggestion-grocery" key={day}>
                      <h2>{day} 시작 주</h2>
                      {dropped?.length ? (
                        <p className="stock-loss">
                          보유량 삭제 ·{' '}
                          {dropped.map((item) => item.name + ' ' + item.value + item.unit).join(', ')}
                        </p>
                      ) : null}
                      <ShoppingChanges changes={shoppingChanges(base, next, day)} />
                    </section>
                  )
                })}
              </>
            )}
          </>
        )}
        <div className="tools">
          <button onClick={close}>취소</button>
          <button
            className="apply-menu"
            disabled={stale || !changed}
            onClick={() => apply(next, summary, other)}
          >
            {occupied ? '두 메뉴 교환' : '이 날짜로 이동'}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
