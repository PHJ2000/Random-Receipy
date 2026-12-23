import { useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, Copy, Plus, Printer, ShoppingBag, Trash2 } from 'lucide-react'
import { byId } from '@/features/recipes/catalog'
import type { Dish } from '@/features/recipes/types'
import {
  dayKey,
  groceryList,
  monday,
  schedule,
  shift,
  shortDate,
  toggle,
  weekdays,
  weekOf,
} from '@/features/recipes/kitchen'
import { useKitchen } from '@/features/recipes/store'
import { DishArt } from './DishArt'
import { Dialog } from './Dialog'
import { WeekSuggestions } from './WeekSuggestions'
import { openDates } from '@/features/recipes/weekPlan'
import { MoveMenu } from './MoveMenu'
import { StockEditor } from './StockEditor'
type Props = {
  start: string
  jump: (day: string) => void
  open: (dish: Dish, day: string, servings?: number) => void
  choose: (day: string) => void
}

export function Planner({ start, jump, open, choose }: Props) {
  const { book, update } = useKitchen()
  const [feedback, setFeedback] = useState<{ week: string; list: typeof book; text: string }>()
  const [editing, setEditing] = useState('')
  const [remove, setRemove] = useState('')
  const [suggesting, setSuggesting] = useState(false)
  const [moving, setMoving] = useState(false)
  const [undo, setUndo] = useState<{
    before: typeof book
    after: typeof book
    message: string
    label: string
    destination?: string
  }>()
  const week = weekOf(start)
  const groceries = groceryList(book, start)
  const need = groceries.filter((i) => !i.have)
  const covered = groceries.filter((i) => !i.quantity && !book.pantry.includes(i.name))
  const selected = groceries.find((i) => i.name === editing)
  const complete = need.filter((i) => i.done)
  const weekTitle = shortDate(start) + ' – ' + shortDate(week[6])
  function check(id: string) {
    const checked = { ...book.checked, [start]: toggle(book.checked[start] || [], id) }
    update({ ...book, checked })
    setFeedback(undefined)
  }
  async function copy() {
    const plain = [weekTitle + ' 장보기', ...need.filter((i) => !i.done).map((i) => '□ ' + i.id)].join('\n')
    try {
      await navigator.clipboard.writeText(plain)
      setFeedback({ week: start, list: book, text: '남은 재료 목록을 복사했어요.' })
    } catch {
      setFeedback({ week: start, list: book, text: plain })
    }
  }
  return (
    <section className="planner">
      <div className="page-heading">
        <h1>주간 식단</h1>
        <p>하루에 한 메뉴씩 담아 필요한 재료를 한꺼번에 챙겨 보세요.</p>
      </div>
      <section className="calendar">
        <div className="section-head week-head">
          <h2>
            <CalendarDays size={22} />
            {start.slice(0, 4)}년 {weekTitle}
          </h2>
          <div className="tools">
            <button
              disabled={start <= '1900-01-01'}
              aria-label="이전 주"
              onClick={() => jump(shift(start, -7))}
            >
              <ArrowLeft size={16} />
            </button>
            <button onClick={() => jump(monday(dayKey()))}>이번 주</button>
            <button
              disabled={start >= monday('2100-12-31')}
              aria-label="다음 주"
              onClick={() => jump(shift(start, 7))}
            >
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
        <div className="week">
          {week.map((day, i) => {
            const meal = book.meals[day]
            const dish = byId.get(meal?.id)
            return (
              <div className="day" key={day} aria-current={day === dayKey() ? 'date' : undefined}>
                <h3>
                  {weekdays[i]} <time dateTime={day}>{Number(day.slice(8))}</time>
                </h3>
                {meal && dish ? (
                  <>
                    <button className="menu" onClick={() => open(dish, day, meal.servings)}>
                      <DishArt art={dish.art} />
                      <span>
                        {dish.title}
                        <small>{meal.servings}인분</small>
                      </span>
                    </button>
                    <button
                      className="delete-meal"
                      onClick={() => setRemove(day)}
                      aria-label={shortDate(day) + ' ' + dish.title + ' 삭제'}
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                ) : (
                  <button
                    className="choose"
                    disabled={day > '2100-12-31'}
                    onClick={() => choose(day)}
                    aria-label={shortDate(day) + ' 메뉴 고르기'}
                  >
                    <Plus size={20} />
                    메뉴 고르기
                  </button>
                )}
              </div>
            )
          })}
        </div>
        <div className="suggestion-actions tools">
          {undo?.after === book && (
            <>
              <span role="status">{undo.message}</span>
              {undo.destination && undo.destination !== start && (
                <button onClick={() => jump(undo.destination!)}>옮긴 주 보기</button>
              )}
              <button
                onClick={() => {
                  update(undo.before)
                  setUndo(undefined)
                }}
              >
                {undo.label}
              </button>
            </>
          )}
          {week.some((day) => book.meals[day]) && (
            <button onClick={() => setMoving(true)}>날짜 이동·교환</button>
          )}
          {openDates(book, start).length > 0 && (
            <button className="apply-menu" onClick={() => setSuggesting(true)}>
              빈 날 메뉴 추천
            </button>
          )}
        </div>
      </section>
      <div className="plan-grid">
        <section className="shopping">
          <div className="section-head">
            <h2>
              <ShoppingBag size={22} />
              장보기{' '}
              <span>
                {complete.length} / {need.length}
              </span>
            </h2>
            <div className="tools">
              <button disabled={complete.length === need.length} onClick={copy}>
                <Copy size={16} />
                남은 목록
              </button>
              <button onClick={() => window.print()}>
                <Printer size={16} />
                인쇄
              </button>
            </div>
          </div>
          {groceries.length > 0 && (
            <p className="hint stock-help">
              분량을 누르면 메뉴별로 필요한 양을 보고 이번 주 보유량을 뺄 수 있어요.
            </p>
          )}
          {feedback?.week === start && feedback.list === book && (
            <p className="notice" role="status">
              {feedback.text}
            </p>
          )}
          {!groceries.length ? (
            <p className="hint">식단에 메뉴를 담으면 인원수에 맞춰 목록이 생겨요.</p>
          ) : (
            complete.length === need.length && (
              <p className="complete" role="status">
                이번 주에 필요한 재료를 다 챙겼어요.
              </p>
            )
          )}
          <div className="groceries">
            {need.map((i) => (
              <div key={i.name} className="grocery-item">
                <label>
                  <input type="checkbox" checked={i.done} onChange={() => check(i.id)} />
                  <span>{i.name}</span>
                </label>
                <button type="button" aria-label={i.name + ' 분량 맞추기'} onClick={() => setEditing(i.name)}>
                  {i.parts.some((p) => p.stock) && <small>보유량 반영</small>}
                  {i.quantity}
                </button>
              </div>
            ))}
          </div>
          {covered.length > 0 && (
            <div className="weekly-stock">
              <h3>이번 주에 충분한 재료</h3>
              <div className="pills">
                {covered.map((i) => (
                  <button
                    key={i.name}
                    aria-label={i.name + ' 분량 맞추기'}
                    onClick={() => setEditing(i.name)}
                  >
                    {i.name} · {i.total} 필요
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
        <section className="pantry">
          <h2>
            집에 있는 재료 <span>{book.pantry.length}</span>
          </h2>
          <p className="hint">모든 주에 적용돼요. 재료를 누르면 장보기 목록에 다시 넣을 수 있어요.</p>
          <div className="pills">
            {book.pantry.map((name) => (
              <button
                key={name}
                aria-label={name + ' 보유 해제'}
                onClick={() => update({ ...book, pantry: toggle(book.pantry, name) })}
              >
                {name} ×
              </button>
            ))}
          </div>
          {!book.pantry.length && <p className="hint">레시피에서 가진 재료를 체크해 주세요.</p>}
        </section>
      </div>
      {moving && (
        <MoveMenu
          start={start}
          close={() => setMoving(false)}
          apply={(next, message, destination) => {
            setUndo({ before: book, after: next, message, label: '날짜 변경 되돌리기', destination })
            update(next)
            setMoving(false)
          }}
        />
      )}
      {suggesting && (
        <WeekSuggestions
          start={start}
          close={() => setSuggesting(false)}
          apply={(next, count) => {
            setUndo({
              before: book,
              after: next,
              message: count + '일의 식단을 담았어요.',
              label: '추천 담기 되돌리기',
            })
            update(next)
            setSuggesting(false)
          }}
        />
      )}
      {selected && (
        <StockEditor key={start + selected.name} start={start} item={selected} close={() => setEditing('')} />
      )}
      {remove && book.meals[remove] && (
        <Dialog title="식단에서 빼기" close={() => setRemove('')}>
          <div className="dialog-copy">
            <h2>{shortDate(remove)} 메뉴를 뺄까요?</h2>
            <p>{byId.get(book.meals[remove].id)?.title}에 필요한 분량만큼 장보기 목록도 변경돼요.</p>
            <div className="tools">
              <button onClick={() => setRemove('')}>취소</button>
              <button
                className="danger"
                onClick={() => {
                  update(schedule(book, remove))
                  setRemove('')
                }}
              >
                식단에서 빼기
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  )
}
