import { useState } from 'react'
import { remaining, setStock, shortDate, stockCount, type Grocery } from '@/features/recipes/kitchen'
import { useBookSnapshot, useKitchen } from '@/features/recipes/store'
import { Dialog } from './Dialog'

type Props = { start: string; item: Grocery; close: () => void }

export function StockEditor({ start, item, close }: Props) {
  const { base, stale } = useBookSnapshot()
  const update = useKitchen((state) => state.update)
  const [values, setValues] = useState(() => item.parts.map((part) => part.stock))
  const [problem, setProblem] = useState('')
  const hasNumbers = item.parts.some((part) => part.count !== null)
  const invalid = values.some((input) => stockCount(input) === null)

  return (
    <Dialog title={item.name + ' 분량'} close={close}>
      <form
        className="dialog-copy stock-editor"
        onSubmit={(event) => {
          event.preventDefault()
          if (stale || invalid) return
          try {
            update(setStock(base, start, item.name, values))
            close()
          } catch (e) {
            setProblem(e instanceof Error ? e.message : '분량을 저장할 수 없어요.')
          }
        }}
      >
        <div>
          <h2>이번 주에 필요한 양 · {item.total}</h2>
          <ul>
            {item.uses.map((use, i) => (
              <li key={i}>
                <span>
                  {shortDate(use.day)} {use.dish} · {use.servings}인분
                </span>
                <strong>{use.quantity}</strong>
              </li>
            ))}
          </ul>
        </div>
        {hasNumbers ? (
          <>
            <p id="stock-guide">
              이번 주 식단에 쓸 만큼만 적어 주세요. 빈칸은 0으로 계산해요. 소수나 분수로 적을 수 있어요.
            </p>
            {item.parts.map((part, i) =>
              part.count === null ? (
                <small key={part.unit}>‘{part.unit}’은 그대로 남겨 둡니다.</small>
              ) : (
                <label key={part.unit}>
                  보유량 ({part.unit})
                  <input
                    value={values[i] ?? ''}
                    autoComplete="off"
                    maxLength={10}
                    placeholder="예) 0.5 또는 1/2"
                    aria-describedby="stock-guide"
                    aria-invalid={stockCount(values[i] ?? '') === null}
                    onChange={(e) => {
                      setProblem('')
                      setValues(values.map((v, j) => (i === j ? e.target.value : v)))
                    }}
                  />
                </label>
              ),
            )}
            {invalid ? (
              <p role="alert">
                0 이상의 수나 분수를 입력하세요. 소수는 셋째 자리까지, 분모는 1~999까지 가능해요.
              </p>
            ) : (
              <output>살 양 · {remaining(item, values) || '충분해요'}</output>
            )}
          </>
        ) : (
          <p>
            정확한 양이 없는 재료라서 보유 분량을 빼기 어려워요. 필요한 만큼 준비했다면 장보기 목록에서
            체크해 주세요.
          </p>
        )}
        {stale && <p role="alert">다른 창에서 목록을 바꿨어요. 닫은 뒤 새 목록에서 다시 확인해 주세요.</p>}
        {problem && <p role="alert">{problem}</p>}
        <div className="tools">
          {hasNumbers ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setValues(item.parts.map(() => ''))
                  setProblem('')
                }}
              >
                분량 지우기
              </button>
              <button type="submit" disabled={invalid || stale}>
                이번 주에 반영
              </button>
            </>
          ) : (
            <button type="button" onClick={close}>
              확인
            </button>
          )}
        </div>
      </form>
    </Dialog>
  )
}
