import { useMemo, useRef, type Dispatch } from 'react'
import { ChevronDown, ChefHat, RotateCcw, SearchX, X } from 'lucide-react'
import { collections, type Collection } from '@/features/recipes/catalog'
import { categories, type Dish } from '@/features/recipes/types'
import { pick } from '@/features/recipes/kitchen'
import {
  findRecipes,
  searchReducer,
  sourceCategories,
  type SearchState,
  type SearchAction,
} from '@/features/recipes/search'
import { IngredientInput } from './IngredientInput'
import { RecipeTile } from './RecipeCard'

type Props = {
  state: SearchState
  dispatch: Dispatch<SearchAction>
  favorites?: string[]
  matches: Dish[]
  open: (dish: Dish) => void
  browseAll: () => void
  clearMessage: () => void
  clearLink: () => void
}

export function RecipeBrowser({
  state,
  dispatch,
  favorites,
  matches,
  open,
  browseAll,
  clearMessage,
  clearLink,
}: Props) {
  const { text, terms, category, max, limit, collection } = state
  const saved = favorites !== undefined
  const results = useRef<HTMLElement>(null)
  const available = useMemo(() => (saved ? categories : sourceCategories(collection)), [saved, collection])
  const hasFilter = terms.length > 0 || category !== '전체' || max > 0

  function showResults() {
    requestAnimationFrame(() => results.current?.scrollIntoView({ block: 'start' }))
  }
  function search(value: string) {
    dispatch({ type: 'search', text: value })
    clearMessage()
    clearLink()
    if (value.trim()) showResults()
  }
  function random() {
    const action = { type: 'draw' } as const
    const winner = pick(findRecipes(searchReducer(state, action), favorites))
    dispatch(action)
    if (winner) open(winner)
    else showResults()
  }
  function clear() {
    dispatch({ type: 'clear' })
    clearMessage()
  }
  function changeCollection(next: Collection) {
    if (next === collection) return
    dispatch({ type: 'source', collection: next })
    clearMessage()
  }
  return (
    <>
      {!saved ? (
        <IngredientInput
          dishes={collections[collection]}
          value={text}
          onChange={(text) => dispatch({ type: 'type', text })}
          onSearch={search}
          onPick={random}
        />
      ) : (
        <div className="page-heading">
          <h1>찜한 요리</h1>
          <p>다시 만들고 싶은 요리를 모아 두세요.</p>
        </div>
      )}
      <section className="results" ref={results} aria-label="레시피 목록">
        {!saved && (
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
            {terms.length ? '검색 결과' : saved ? '나의 레시피' : '레시피 둘러보기'}{' '}
            <span>{matches.length}</span>
          </h2>
          <label className="duration">
            <select
              aria-label="조리 시간"
              value={max}
              onChange={(e) => {
                dispatch({ type: 'time', minutes: Number(e.target.value) })
              }}
            >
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
            <button
              key={value}
              aria-pressed={category === value}
              onClick={() => {
                dispatch({ type: 'category', value })
              }}
            >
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
              <button className="primary" onClick={() => dispatch({ type: 'more' })}>
                요리 더 보기 · {limit} / {matches.length}
              </button>
            )}
          </div>
        ) : (
          <div className="empty">
            {saved && !favorites?.length ? (
              <>
                <ChefHat size={40} />
                <h3>아직 찜한 요리가 없어요</h3>
                <p>메뉴 위의 책갈피를 누르면 여기에 보관돼요.</p>
                <button className="primary" onClick={() => browseAll()}>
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
  )
}
