import { useState } from 'react'
import { ArrowLeftRight, Shuffle } from 'lucide-react'
import { byId } from '@/features/recipes/catalog'
import { dayKey, shortDate, weekdays, weekOf, type Book } from '@/features/recipes/kitchen'
import {
  menuPool,
  openDates,
  previewWeek,
  suggestMenus,
  type MenuSource,
} from '@/features/recipes/weekPlan'
import { useKitchen } from '@/features/recipes/store'
import { Dialog } from './Dialog'
import { DishArt } from './DishArt'

type Props = {
  start: string
  close: () => void
  apply: (next: Book, count: number) => void
}

export function WeekSuggestions({ start, close, apply }: Props) {
  const book = useKitchen((s) => s.book)
  const [base] = useState(book)
  const week = weekOf(start)
  const open = openDates(base, start)
  const [source, setSource] = useState<MenuSource>('cookrcp')
  const [minutes, setMinutes] = useState(0)
  const [pantry, setPantry] = useState('')
  const [servings, setServings] = useState(2)
  const [days, setDays] = useState(() => open.filter((day) => day >= dayKey()))
  const pool = menuPool(base, start, source, minutes, pantry)
  const [dishes, setDishes] = useState(() => suggestMenus(days, pool))
  const { next, count, changes } = previewWeek(base, start, dishes, servings)
  const stale = book !== base
  const filled = days.filter((day) => dishes[day])
  const spare = pool.length > count

  function changePool(nextSource: MenuSource, limit: number, ingredient = pantry) {
    setPantry(ingredient)
    setSource(nextSource)
    setMinutes(limit)
    setDishes(suggestMenus(days, menuPool(base, start, nextSource, limit, ingredient)))
  }

  function choose(selected: string[]) {
    setDays(selected)
    setDishes(suggestMenus(selected, pool, dishes))
  }

  function redraw() {
    const first = filled[0]
    const result = suggestMenus(days, pool)
    if (first && first === days[0] && result[first] === dishes[first]) {
      if (spare) return setDishes(suggestMenus(days, pool, result, first))
      const second = days[1]
      ;[result[first], result[second]] = [result[second], result[first]]
    }
    setDishes(result)
  }

  return (
    <Dialog title="빈 날 메뉴 추천" close={close} wide>
      <div className="menu-preview dialog-copy">
        <div className="suggestion-setup">
          {!!base.pantry.length && (
            <label>
              집에 있는 재료
              <select value={pantry} onChange={(e) => changePool(source, minutes, e.target.value)}>
                <option value="">제한 없음</option>
                {base.pantry.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            추천 자료
            <select value={source} onChange={(e) => changePool(e.target.value as MenuSource, minutes)}>
              <option value="cookrcp">기본 자료</option>
              <option value="kitchen">한그릇 키친</option>
              <option value="saved">찜한 요리</option>
            </select>
          </label>
          <label>
            조리 시간
            <select value={minutes} onChange={(e) => changePool(source, Number(e.target.value))}>
              <option value={0}>모든 시간</option>
              {[10, 15, 20, 30].map((n) => (
                <option key={n} value={n}>
                  {n}분 이내
                </option>
              ))}
            </select>
          </label>
          <label>
            인원
            <select value={servings} onChange={(e) => setServings(Number(e.target.value))}>
              {Array.from({ length: 8 }, (_, i) => (
                <option value={i + 1} key={i}>
                  {i + 1}인분
                </option>
              ))}
            </select>
          </label>
        </div>
        <p>
          이미 담은 메뉴는 그대로 두고 선택한 날에 서로 다른 요리를 추천해요.
          {pantry && ' 재료표에 ‘' + pantry + '’ 항목이 있는 요리만 찾아요.'}
          {source === 'saved' && ' 찜에는 여러 자료의 요리가 섞여 있을 수 있어요.'}
        </p>
        <div className="suggestion-grid">
          <section>
            <div className="section-head tools">
              <button onClick={() => choose(days.length === open.length ? [] : open)}>
                {days.length === open.length ? '선택 해제' : '빈 날 모두 선택'}
              </button>
              <button disabled={!count || pool.length < 2} onClick={redraw}>
                <Shuffle size={15} />
                다시 추천
              </button>
            </div>
            <ul className="suggestion-days">
              {week.map((day, i) => {
                const planned = base.meals[day]
                const dish = byId.get(planned?.id) ?? dishes[day]
                const date = shortDate(day)
                const other = filled.length > 1 ? filled[(filled.indexOf(day) + 1) % filled.length] : day
                const active = days.includes(day)
                const available = open.includes(day)
                return (
                  <li key={day}>
                    <label>
                      <input
                        type="checkbox"
                        aria-label={date + ' 추천'}
                        disabled={!available}
                        checked={active}
                        onChange={() =>
                          choose(open.filter((d) => (d === day ? !active : days.includes(d))))
                        }
                      />
                      <span>
                        {date} {weekdays[i]}
                      </span>
                    </label>
                    {dish ? (
                      <>
                        <DishArt art={dish.art} />
                        <div>
                          <b>{dish.title}</b>
                          <small>
                            {planned ? '기존 식단 · ' : ''}
                            {planned?.servings ?? servings}인분
                            {dish.minutes ? ` · 약 ${dish.minutes}분` : ''}
                          </small>
                        </div>
                        {!planned && (spare || count > 1) && (
                          <button
                            className="icon-btn"
                            aria-label={
                              spare
                                ? date + ' 다시 추천'
                                : date + ' 메뉴를 ' + shortDate(other) + ' 메뉴와 교환'
                            }
                            title={spare ? '이 날만 다시 추천' : shortDate(other) + ' 메뉴와 교환'}
                            onClick={() =>
                              setDishes(
                                spare
                                  ? suggestMenus(days, pool, dishes, day)
                                  : { ...dishes, [day]: dishes[other], [other]: dish },
                              )
                            }
                          >
                            {spare ? <Shuffle size={17} /> : <ArrowLeftRight size={17} />}
                          </button>
                        )}
                      </>
                    ) : (
                      <small className="empty-slot">
                        {!available ? '지원 기간 밖' : active ? '추천할 요리 부족' : '비워 둘게요'}
                      </small>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
          <section className="suggestion-grocery">
            <h2>
              장보기 변경 <span>{changes.length}개</span>
            </h2>
            <p>집에 있는 양을 빼고 새로 사거나 분량이 바뀌는 재료예요.</p>
            {changes.length === 0 ? (
              <p>달라지는 재료가 없어요.</p>
            ) : (
              <ul tabIndex={0} aria-label="장보기 변경 미리보기">
                {changes.map((i) => (
                  <li key={i.name}>
                    <span>
                      {i.name}
                      {i.unchecked && <small>구매 체크 해제</small>}
                    </span>
                    <b>
                      {i.previous && <span>{i.previous} → </span>}
                      {i.quantity}
                    </b>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <div className="suggestion-end">
          {stale ? (
            <p role="alert">다른 창에서 목록이 바뀌었어요. 닫고 다시 추천받으세요.</p>
          ) : (
            <p role="status">
              {!days.length
                ? '메뉴를 담을 날을 선택하세요.'
                : count < days.length
                  ? `${days.length - count}일은 비워 둬요. 자료나 시간을 바꿔 보세요.`
                  : `선택한 ${count}일에만 메뉴를 추가해요.`}
            </p>
          )}
          <div className="tools">
            <button onClick={close}>취소</button>
            <button className="apply-menu" disabled={stale || !count} onClick={() => apply(next, count)}>
              {count}일 식단에 담기
            </button>
          </div>
        </div>
      </div>
    </Dialog>
  )
}
