import { useState } from 'react'
import { Bookmark, CalendarPlus, Check, Clock3, Copy, Dices, Minus, Plus, Printer, Users } from 'lucide-react'
import type { Dish } from '@/features/recipes/catalog'
import { byId } from '@/features/recipes/catalog'
import { dayKey, scaled, toggle, type Meal } from '@/features/recipes/kitchen'
import { useKitchen } from '@/features/recipes/store'
import { DishArt } from './DishArt'
import { Dialog } from './Dialog'

type TileProps = { dish: Dish; open: () => void }
function Favorite({ dish }: { dish: Dish }) {
  const { book, update } = useKitchen()
  const active = book.favorites.includes(dish.id)
  return (
    <button
      className="bookmark icon-btn"
      aria-label={dish.title + ' 찜'}
      aria-pressed={active}
      onClick={() => update({ ...book, favorites: toggle(book.favorites, dish.id) })}
    >
      <Bookmark size={19} fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}
export function RecipeTile({ dish, open }: TileProps) {
  return (
    <article className="recipe-tile" data-kind={dish.category}>
      <button className="recipe-link" onClick={open} aria-label={dish.title + ' 자세히 보기'}>
        <span className="recipe-photo">
          <DishArt art={dish.art} />
        </span>
        <span className="tile-label">
          <strong>{dish.title}</strong>
          <span className="origin-label">{dish.origin}</span>
          <span className="tile-meta">
            {dish.category}
            <i />
            {dish.minutes && (
              <>
                <Clock3 size={15} />
                {dish.minutes}분
              </>
            )}
            <i />
            <Users size={15} />
            {dish.servings}인분
          </span>
        </span>
      </button>
      <Favorite dish={dish} />
    </article>
  )
}

type Props = {
  dish: Dish
  close: () => void
  date?: string
  servings?: number
  save: (day: string, meal: Meal) => void
  reroll?: () => void
}
const nutrients = [
  ['calories', '열량', 'kcal'],
  ['carbohydrate', '탄수화물', 'g'],
  ['protein', '단백질', 'g'],
  ['fat', '지방', 'g'],
  ['sodium', '나트륨', 'mg'],
  ['weight', '중량', 'g'],
] as const

export function RecipeCard({ dish, close, date, servings, save, reroll }: Props) {
  const { book, update } = useKitchen()
  const [count, setCount] = useState(servings ?? dish.servings)
  const [day, setDay] = useState(date ?? dayKey())
  const [steps, setSteps] = useState<string[]>([])
  const [shareMessage, setShareMessage] = useState('')
  const current = book.meals[day]
  const replacing = current && current.id !== dish.id
  const remaining = dish.ingredients.filter((i) => !book.pantry.includes(i.name))
  async function copy() {
    const url = new URL(location.href)
    url.search = ''
    url.hash = ''
    url.searchParams.set('r', dish.id)
    const file = location.protocol === 'file:'
    const text = file
      ? [
          dish.title + ' · ' + count + '인분',
          dish.ingredients.map((i) => i.name + ' ' + scaled(i.measure, count, dish.servings)).join(', '),
          ...dish.instructions.map((s, i) => `${i + 1}. ${s}`),
        ].join('\n')
      : url.href
    try {
      await navigator.clipboard.writeText(text)
      setShareMessage(file ? '레시피를 복사했어요.' : '레시피 링크를 복사했어요.')
    } catch {
      setShareMessage(text)
    }
  }
  return (
    <Dialog title="레시피 상세" close={close} wide>
      <div className="detail" data-kind={dish.category}>
        <div className="detail-cover">
          <DishArt art={dish.art} />
          <Favorite dish={dish} />
        </div>
        <div className="dish-head">
          <p className="eyeline">
            {dish.origin} · {dish.category}
            {dish.minutes ? ' · 약 ' + dish.minutes + '분' : ''}
          </p>
          <h2>{dish.title}</h2>
          <div className="tools no-print">
            <button onClick={copy}>
              <Copy size={16} />
              {location.protocol === 'file:' ? '내용 복사' : '링크 복사'}
            </button>
            <button onClick={() => window.print()}>
              <Printer size={16} />
              인쇄
            </button>
            {reroll && (
              <button onClick={reroll}>
                <Dices size={17} />
                다시 추천
              </button>
            )}
          </div>
          {shareMessage && (
            <p role="status" className="notice">
              {shareMessage}
            </p>
          )}
          <div className="counter">
            <span>조리 인원</span>
            <button
              className="icon-btn"
              disabled={count === 1}
              aria-label="1인분 줄이기"
              onClick={() => setCount((n) => n - 1)}
            >
              <Minus size={17} />
            </button>
            <strong aria-live="polite">{count}인분</strong>
            <button
              className="icon-btn"
              disabled={count === 8}
              aria-label="1인분 늘리기"
              onClick={() => setCount((n) => n + 1)}
            >
              <Plus size={17} />
            </button>
          </div>
          <div className="add-plan no-print">
            <label>
              <span>식단 날짜</span>
              <input
                type="date"
                min="1900-01-01"
                max="2100-12-31"
                value={day}
                onChange={(e) => setDay(e.currentTarget.value)}
              />
            </label>
            <button
              type="button"
              disabled={!day || day < '1900-01-01' || day > '2100-12-31'}
              className="primary"
              onClick={() => save(day, { id: dish.id, servings: count })}
            >
              <CalendarPlus size={17} />
              {replacing ? '메뉴 바꾸기' : current ? '식단 수정' : '식단에 담기'}
            </button>
          </div>
          {replacing && (
            <p className="notice">
              선택한 날짜에 담긴 {byId.get(current.id)?.title} 대신 이 메뉴가 들어가요.
            </p>
          )}
        </div>
        <section className="ingredients">
          <h3>
            준비 재료 <span>{dish.ingredients.length}가지</span>
          </h3>
            {dish.origin === 'COOKRCP01 형식 예시' && (
              <p className="hint">예시의 재료표에 적힌 분량만 표시해요. 조리 단계에만 나오는 양념도 확인하세요.</p>
            )}
          {dish.servingNote && <p className="hint">{dish.servingNote} 중량과 부피를 우선하며 ‘약간’은 그대로 표시해요.{' '}
            {dish.sourceUrl && <a target="_blank" rel="noreferrer" href={dish.sourceUrl}>원문 보기 (PDF)</a>}
          </p>}
          <p className="hint no-print">집에 있는 재료를 체크하면 모든 식단의 장보기 목록에서 빼요.</p>
          <ul>
            {dish.ingredients.map(({ name, measure }, i) => (
              <li key={i}>
                <label>
                  <input
                    type="checkbox"
                    checked={book.pantry.includes(name)}
                    onChange={() => update({ ...book, pantry: toggle(book.pantry, name) })}
                  />
                  {name}
                  <span>{scaled(measure, count, dish.servings)}</span>
                </label>
              </li>
            ))}
          </ul>
          <p className="hint no-print" aria-live="polite">
            더 필요한 재료 {remaining.length}가지
          </p>
        </section>
        <section className="directions">
          <h3>
            만드는 순서{' '}
            <span className="no-print">
              {steps.length} / {dish.instructions.length}
            </span>
          </h3>
          <ol>
            {dish.instructions.map((line, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-pressed={steps.includes(String(i))}
                  onClick={() => setSteps(toggle(steps, String(i)))}
                >
                  <span>{steps.includes(String(i)) ? <Check size={16} /> : i + 1}</span>
                  {line}
                </button>
              </li>
            ))}
          </ol>
          {steps.length === dish.instructions.length && (
            <p className="complete" role="status">
              완성했어요. 맛있게 드세요!
            </p>
          )}
          {dish.tip && (
            <p className="tip">
              <strong>조리 팁</strong>
              {dish.tip}
            </p>
          )}
          {dish.nutrition && (
            <aside className="nutrition">
              <h4>기존 레시피의 영양 정보</h4>
              <p>
                {nutrients.map(([key, title, unit]) =>
                  dish.nutrition?.[key] != null ? (
                    <span key={key}>
                      {title} {dish.nutrition[key]}
                      {unit}
                    </span>
                  ) : null,
                )}
              </p>
              <p className="hint">자료에 기재된 값이며 선택 인원에 따라 환산하지 않아요.</p>
            </aside>
          )}
          <p className="hint">
            레시피 · {dish.origin} {dish.sourceNote} {dish.minutes ? '조리 시간은 예상치예요.' : ''}
          </p>
        </section>
      </div>
    </Dialog>
  )
}
