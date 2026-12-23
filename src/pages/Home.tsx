import { useEffect, useMemo, useReducer, useState } from 'react'
import { Archive, Bookmark, CalendarDays, Utensils, X } from 'lucide-react'
import { RecipeBrowser } from '@/components/RecipeBrowser'
import { RecipeCard } from '@/components/RecipeCard'
import { Planner } from '@/components/Planner'
import { Backup } from '@/components/Backup'
import { byId } from '@/features/recipes/catalog'
import type { Dish } from '@/features/recipes/types'
import { dayKey, monday, pick, schedule, shortDate, type Meal } from '@/features/recipes/kitchen'
import { alternatives, findRecipes, initialSearch, searchReducer } from '@/features/recipes/search'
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
  const [query, dispatch] = useReducer(searchReducer, initialQuery, initialSearch)
  const [detail, setDetail] = useState<Detail | null>(initialRecipe ? { dish: initialRecipe } : null)
  const [start, setStart] = useState(() => monday(dayKey()))
  const [target, setTarget] = useState('')
  const [backup, setBackup] = useState(false)
  const [message, setMessage] = useState(
    params.has('r') && !initialRecipe ? '공유한 레시피가 없어요. 다른 요리를 골라 보세요.' : '',
  )
  useEffect(watchBook, [])
  const favorites = tab === 'saved' ? book.favorites : undefined
  const { terms, category, max, collection } = query
  const matches = useMemo(
    () => findRecipes({ terms, category, max, collection }, favorites),
    [terms, category, max, collection, favorites],
  )
  const rerolls = detail && tab !== 'week' ? alternatives(matches, detail.dish) : []

  function open(dish: Dish, date = target, servings?: number) {
    setDetail({ dish, date: date || undefined, servings })
    urlForRecipe(dish.id)
  }
  function close() {
    setDetail(null)
    urlForRecipe()
  }
  function navigate(next: Tab) {
    dispatch({ type: 'navigate' })
    setMessage('')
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
          <RecipeBrowser
            state={query}
            dispatch={dispatch}
            matches={matches}
            favorites={favorites}
            open={open}
            browseAll={() => navigate('recipes')}
            clearMessage={() => setMessage('')}
            clearLink={() => urlForRecipe()}
          />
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
            rerolls.length > 0
              ? () => {
                  const other = pick(rerolls)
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
