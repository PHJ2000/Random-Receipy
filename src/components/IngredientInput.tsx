import { Dices, Plus, Search, X } from 'lucide-react'
import { parseIngredients } from '@/features/recipes/kitchen'
import { Feast } from './DishArt'

type Props = {
  dishes: import('@/features/recipes/catalog').Dish[]
  value: string
  onChange: (input: string) => void
  onSearch: (input: string) => void
  onPick: () => void
}


export function IngredientInput({ dishes, value, onChange, onSearch, onPick }: Props) {
  const words = parseIngredients(value)
  const names = dishes.flatMap((dish) => dish.ingredients.map((ingredient) => ingredient.name))
  const suggested = [...new Set([
    ...['달걀', '김치', '두부', '밥', '새우', '사과', '부추', '양파'].filter((n) => names.some((x) => x.includes(n))),
    ...names,
  ])].slice(0, 6)
  return (
    <section className="hero">
      <div className="hero-copy">
        <p className="kicker">
          <span /> 냉장고 속 재료로 만드는 집밥
        </p>
        <h1>
          오늘은 뭘 해 먹을까<span>?</span>
        </h1>
        <p>재료를 쉼표로 구분하면 모두 들어가는 요리를 찾아요.</p>
        <form
          className="finder"
          onSubmit={(e) => {
            e.preventDefault()
            onSearch(value)
          }}
        >
          <div className="search-wrap">
            <Search size={21} aria-hidden="true" />
            <input
              type="search"
              name="ingredients"
              aria-label="재료 검색"
              maxLength={160}
              placeholder={'예) ' + dishes[0].ingredients.slice(0, 2).map((i) => i.name).join(', ')}
              autoComplete="off"
              value={value}
              onChange={(e) => onChange(e.currentTarget.value)}
            />
          </div>
          <button className="primary" type="submit">
            찾기
          </button>
          <button type="button" className="roll" onClick={onPick}>
            <Dices size={19} />
            랜덤 추천
          </button>
        </form>
        <div className="suggestions" aria-label="자주 쓰는 재료">
          {suggested.map((name) => {
            const has = words.includes(name)
            return (
              <button
                key={name}
                type="button"
                aria-pressed={has}
                onClick={() => {
                  const next = (has ? words.filter((w) => w !== name) : [...words, name]).join(', ')
                  if (next.length <= 160) onSearch(next)
                }}
              >
                {has ? <X size={14} /> : <Plus size={14} />}
                {name}
              </button>
            )
          })}
        </div>
      </div>
      <Feast />
    </section>
  )
}
