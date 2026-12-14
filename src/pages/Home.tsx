import { useEffect, useRef, useState } from 'react'
import {
  Archive,
  Bookmark,
  CalendarDays,
  ChevronDown,
  ChefHat,
  RotateCcw,
  SearchX,
  Utensils,
  X,
} from 'lucide-react'
import { IngredientInput } from '@/components/IngredientInput'
import { RecipeCard, RecipeTile } from '@/components/RecipeCard'
import { Planner } from '@/components/Planner'
import { Backup } from '@/components/Backup'
import { categories, byId, collections, type Collection, type Category, type Dish } from '@/features/recipes/catalog'
import {
  dayKey,
  filterRecipes,
  monday,
  parseIngredients,
  pick,
  schedule,
  shortDate,
  type Meal,
} from '@/features/recipes/kitchen'
import { useKitchen, watchBook } from '@/features/recipes/store'

type Tab = 'recipes' | 'saved' | 'week'
type Detail = { dish: Dish; date?: string; servings?: number }
const params = new URLSearchParams(location.search)
const initialRecipe = byId.get(params.get('r') ?? '')
const initialQuery = (params.get('i') ?? '').slice(0, 160)

function urlForRecipe(id?: string) {
  if (location.protocol === 'file:') return
  const url = new URL(location.href)
  url.search = ''
  if (id) url.searchParams.set('r', id)
  history.replaceState(null, '', url)
}

export default function Home() {
  const { book, warning, update } = useKitchen()
  const [tab, setTab] = useState<Tab>('recipes')
  const [collection, setCollection] = useState<Collection>('cookrcp')
  const [text, setText] = useState(initialQuery)
  const [terms, setTerms] = useState(parseIngredients(initialQuery))
  const [category, setCategory] = useState<Category | '전체'>('전체')
  const [max, setMax] = useState(0)
  const [limit, setLimit] = useState(24)
  const [detail, setDetail] = useState<Detail | null>(initialRecipe ? { dish: initialRecipe } : null)
  const [start, setStart] = useState(() => monday(dayKey()))
  const [target, setTarget] = useState('')
  const [backup, setBackup] = useState(false)
  const [message, setMessage] = useState(
    params.has('r') && !initialRecipe ? '공유한 레시피가 없어요. 다른 요리를 골라 보세요.' : '',
  )
  const results = useRef<HTMLElement>(null)
  useEffect(watchBook, [])
  const only = tab === 'saved' ? book.favorites : undefined
  const pool = tab === 'saved' ? 'saved' : collection
  const matches = filterRecipes(terms, category, max, only, pool)
  const rerolls = detail && tab !== 'week' && matches.some((dish) => dish.id === detail.dish.id)
    ? matches.filter((dish) => dish.origin === detail.dish.origin)
    : []
  const available = tab === 'saved' ? categories : categories.filter((c) =>
    collections[collection].some((dish) => dish.category === c),
  )
  const hasFilter = terms.length > 0 || category !== '전체' || max > 0

  function open(dish: Dish, date = target, servings?: number) {
    setDetail({ dish, date: date || undefined, servings })
    urlForRecipe(dish.id)
  }
  function close() {
    setDetail(null)
    urlForRecipe()
  }
  function showResults() {
    requestAnimationFrame(() => results.current?.scrollIntoView({ block: 'start' }))
  }
  function search(value: string) {
    setLimit(24)
    setText(value)
    setTerms(parseIngredients(value))
    setMessage('')
    urlForRecipe()
    if (value.trim()) showResults()
  }
  function random() {
    const words = parseIngredients(text)
    setTerms(words)
    const winner = pick(filterRecipes(words, category, max, only, pool), detail?.dish.id)
    if (winner) open(winner)
    else showResults()
  }
  function clear() {
    setText('')
    setTerms([])
    setCategory('전체')
    setMax(0)
    setLimit(24)
    setMessage('')
  }
  function changeCollection(next: Collection) {
    if (next === collection) return
    setLimit(24)
    setCollection(next)
    setCategory('전체')
    setTerms(parseIngredients(text))
    setMessage('')
  }
  function navigate(next: Tab) {
    setCollection('cookrcp')
    clear()
    setTarget('')
    setTab(next)
    urlForRecipe()
    window.scrollTo(0, 0)
  }
  function save(day: string, meal: Meal) {
    update(schedule(book, day, meal))
    setStart(monday(day))
    close()
    navigate('week')
    setMessage(
      shortDate(day) + ' ' + byId.get(meal.id)?.title + ' ' + meal.servings + '인분을 식단에 담았어요.',
    )
  }
  return (
    <>
      <a href="#main" className="skip">
        본문 바로가기
      </a>
      <header className="masthead">
        <div className="shell nav">
          <button className="brand" onClick={() => navigate('recipes')} aria-label="한그릇 홈">
            <svg viewBox="0 0 44 42" aria-hidden="true">
              <path fill="#245541" d="M2 20h40c-2 13-10 17-20 17S4 33 2 20" />
              <path fill="none" stroke="#245541" strokeWidth="3" d="M14 38h16" />
              <path d="M6 17C6 12 10 7 16 9Q22 0 29 8Q38 8 38 17Z" fill="#e88037" />
              <path d="M23 6Q23 -1 32 1Q32 7 23 6" fill="#245541" />
            </svg>
            한그릇
          </button>
          <nav aria-label="메인 메뉴">
            <button aria-current={tab === 'recipes' ? 'page' : undefined} onClick={() => navigate('recipes')}>
              <Utensils size={17} />
              레시피
            </button>
            <button aria-current={tab === 'saved' ? 'page' : undefined} onClick={() => navigate('saved')}>
              <Bookmark size={17} />
              찜한 요리{book.favorites.length > 0 && <span>{book.favorites.length}</span>}
            </button>
            <button aria-current={tab === 'week' ? 'page' : undefined} onClick={() => navigate('week')}>
              <CalendarDays size={17} />
              주간 식단
            </button>
          </nav>
          <button className="backup" onClick={() => setBackup(true)}>
            <Archive size={18} />
            백업
          </button>
        </div>
      </header>
      <main className="shell" id="main">
        {warning && (
          <div className="banner" role="alert">
            {warning}
            <button onClick={() => setBackup(true)}>백업 열기</button>
          </div>
        )}
        {message && (
          <div className="banner" role="status">
            {message}
            <button aria-label="알림 닫기" onClick={() => setMessage('')}>
              <X size={17} />
            </button>
          </div>
        )}
        {target && (
          <div className="banner">
            {shortDate(target)} 식단에 담을 메뉴를 골라 주세요.
            <button onClick={() => navigate('week')}>식단으로 돌아가기</button>
          </div>
        )}
        {tab === 'week' ? (
          <Planner
            key={start}
            start={start}
            jump={(day) => {
              setMessage('')
              setStart(day)
            }}
            open={open}
            choose={(date) => {
              navigate('recipes')
              setTarget(date)
            }}
          />
        ) : (
          <>
            {tab === 'recipes' ? (
              <IngredientInput dishes={collections[collection]} value={text} onChange={setText} onSearch={search} onPick={random} />
            ) : (
              <div className="page-heading">
                <h1>찜한 요리</h1>
                <p>다시 만들고 싶은 요리를 모아 두세요.</p>
              </div>
            )}
            <section className="results" ref={results} aria-label="레시피 목록">
              {tab === 'recipes' && (
                <div className="recipe-source">
                  <div role="group" aria-label="추천 자료 선택">
                    <button aria-pressed={collection === 'cookrcp'} onClick={() => changeCollection('cookrcp')}>
                      기본 자료 <span>{collections.cookrcp.length}</span>
                    </button>
                    <button aria-pressed={collection === 'kitchen'} onClick={() => changeCollection('kitchen')}>
                      한그릇 키친 <span>{collections.kitchen.length}</span>
                    </button>
                    <button aria-pressed={collection === 'examples'} onClick={() => changeCollection('examples')}>
                      이전 예시 <span>{collections.examples.length}</span>
                    </button>
                  </div>
                  <p aria-live="polite">
                    {collection !== 'kitchen'
                      ? collection === 'examples'
                        ? 'COOKRCP01 형식의 내장 예시에서만 찾아요. 식약처 원자료와 대조하기 전이에요.'
                        : '사전에 등록한 식약처 COOKRCP01 자료에서만 찾아요. 상세 화면에서 자료 기준일을 확인하세요.'
                      : '한그릇 키친에서 직접 작성한 요리만 찾아요. 기본 추천에는 포함되지 않아요.'}
                  </p>
                </div>
              )}
              <div className="section-head">
                <h2 aria-live="polite">
                  {terms.length ? '검색 결과' : tab === 'saved' ? '나의 레시피' : '레시피 둘러보기'}{' '}
                  <span>{matches.length}</span>
                </h2>
                <label className="duration">
                  <select aria-label="조리 시간" value={max} onChange={(e) => { setMax(Number(e.target.value)); setLimit(24) }}>
                    <option value={0}>모든 시간</option>
                    {[10, 15, 20, 30].map((n) => (
                      <option value={n} key={n}>
                        {n}분 이내
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} />
                </label>
              </div>
              <div className="filters">
                {(['전체', ...available] as const).map((value) => (
                  <button key={value} aria-pressed={category === value} onClick={() => { setCategory(value); setLimit(24) }}>
                    {value}
                  </button>
                ))}
                {hasFilter && (
                  <button className="clear" onClick={clear}>
                    <RotateCcw size={15} />
                    초기화
                  </button>
                )}
              </div>
              {terms.length > 0 && (
                <div className="terms">
                  {terms.map((term) => (
                    <button
                      key={term}
                      onClick={() => search(terms.filter((t) => t !== term).join(', '))}
                      aria-label={term + ' 조건 빼기'}
                    >
                      {term}
                      <X size={15} />
                    </button>
                  ))}
                </div>
              )}
              {matches.length ? (
                <div className="catalog">
                  {matches.slice(0, limit).map((dish) => (
                    <RecipeTile dish={dish} key={dish.id} open={() => open(dish)} />
                  ))}
                  {matches.length > limit && (
                    <button className="primary" onClick={() => setLimit(limit + 24)}>
                      요리 더 보기 · {limit} / {matches.length}
                    </button>
                  )}
                </div>
              ) : (
                <div className="empty">
                  {tab === 'saved' && !book.favorites.length ? (
                    <>
                      <ChefHat size={40} />
                      <h3>아직 찜한 요리가 없어요</h3>
                      <p>메뉴 위의 책갈피를 누르면 여기에 보관돼요.</p>
                      <button className="primary" onClick={() => navigate('recipes')}>
                        요리 둘러보기
                      </button>
                    </>
                  ) : (
                    <>
                      <SearchX size={40} />
                      <h3>조건에 맞는 요리가 없어요</h3>
                      <p>재료를 하나 빼거나 조리 시간과 분류를 바꿔 보세요.</p>
                      <button className="primary" onClick={clear}>
                        조건 모두 지우기
                      </button>
                    </>
                  )}
                </div>
              )}
            </section>
          </>
        )}
      </main>
      <footer className="shell">
        <strong>
          한그릇 <small>Random Receipy</small>
        </strong>
        <span>찜과 식단은 이 브라우저에만 저장돼요.</span>
      </footer>
      {detail && (
        <RecipeCard
          key={detail.dish.id}
          {...detail}
          save={save}
          close={close}
          reroll={
            rerolls.length > 1
              ? () => {
                  const other = pick(rerolls, detail.dish.id)
                  if (other) open(other)
                }
              : undefined
          }
        />
      )}
      {backup && <Backup close={() => setBackup(false)} />}
    </>
  )
}
