import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { dayKey, verifyBook, type Book } from '@/features/recipes/kitchen'
import { useKitchen } from '@/features/recipes/store'
import { Dialog } from './Dialog'

export function Backup({ close }: { close: () => void }) {
  const { book, restore } = useKitchen()
  const selection = useRef(0)
  const [candidate, setCandidate] = useState<Book | null>(null)
  const [feedback, setFeedback] = useState('')
  function download() {
    const file = new Blob([JSON.stringify(book)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = 'hangeureut-' + dayKey() + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  async function load(file?: File) {
    if (!file) return
    const current = ++selection.current
    setCandidate(null)
    setFeedback('')
    try {
      if (file.size > 4_000_000) throw Error('파일은 4MB까지만 읽을 수 있어요.')
      const text = await file.text()
      if (current !== selection.current) return
      const verified = verifyBook(JSON.parse(text))
      if (JSON.stringify(verified).length > 1_000_000) throw Error('저장 가능한 백업 크기를 초과했어요.')
      setCandidate(verified)
    } catch (e) {
      if (current !== selection.current) return
      setFeedback(
        e instanceof SyntaxError
          ? 'JSON 형식의 백업 파일을 골라 주세요.'
          : e instanceof Error
            ? e.message
            : '백업을 읽을 수 없어요.',
      )
    }
  }
  return (
    <Dialog title="보관과 백업" close={close}>
      <div className="dialog-copy">
        <h2>내 부엌 보관하기</h2>
        <p>
          찜, 식단, 장보기 체크, 집에 있는 재료를 이 브라우저에 저장해요. 다른 기기로 옮기거나 기록을 지우기
          전에 파일을 받아 두세요.
        </p>
        <div className="tools">
          <button onClick={download}>
            <Download size={17} />
            백업 내려받기
          </button>
          <label className="upload">
            <Upload size={17} />
            백업 불러오기
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                void load(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
        </div>
        {candidate && (
          <div className="confirm-panel">
            <h3>이 백업으로 교체할까요?</h3>
            <p>
              찜 {candidate.favorites.length}개 · 식단 {Object.keys(candidate.meals).length}일 · 보유 재료{' '}
              {candidate.pantry.length}개
              {Object.keys(candidate.stock ?? {}).length > 0 &&
                ` · 주간 보유량 ${Object.keys(candidate.stock ?? {}).length}주`}
            </p>
            <p>현재 보관함의 내용이 바뀝니다. 교체한 뒤에는 되돌릴 수 없어요.</p>
            <div className="tools">
              <button onClick={() => setCandidate(null)}>취소</button>
              <button
                className="danger"
                onClick={() => {
                  restore(candidate)
                  setCandidate(null)
                  setFeedback('백업을 불러왔어요.')
                }}
              >
                확인하고 교체
              </button>
            </div>
          </div>
        )}
        {feedback && (
          <p className="notice" role="status">
            {feedback}
          </p>
        )}
      </div>
    </Dialog>
  )
}
