import type { shoppingChanges } from '@/features/recipes/weekPlan'

export function ShoppingChanges({ changes }: { changes: ReturnType<typeof shoppingChanges> }) {
  return (
    <>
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
                {i.quantity || '구매 불필요'}
              </b>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
