import { useState } from 'react'
import { create } from 'zustand'
import { blankBook, verifyBook, type Book } from './kitchen'

export const storageKey = 'random-receipy:book:v1'
type Kitchen = {
  book: Book
  warning: string
  update: (book: Book) => void
  restore: (book: Book) => void
}
function read() {
  try {
    const raw = localStorage.getItem(storageKey)
    return { book: raw === null ? blankBook() : verifyBook(JSON.parse(raw)), warning: '' }
  } catch {
    // Do not overwrite a corrupt book or a newer schema on first render.
    return {
      book: blankBook(),
      warning: '저장소를 읽을 수 없어 임시로 사용 중이에요. 작업 후 백업을 내려받으세요.',
    }
  }
}

export const useKitchen = create<Kitchen>((set, get) => {
  function write(book: Book, replace = false) {
    let warning = get().warning
    if (!warning || replace) {
      try {
        const encoded = JSON.stringify(book)
        if (encoded.length > 1000000) throw Error('저장 한도')
        localStorage.setItem(storageKey, encoded)
        warning = ''
      } catch {
        warning = '저장 공간이 부족하거나 차단됐어요. 창을 닫기 전에 백업을 내려받으세요.'
      }
    }
    set({ book, warning })
  }
  return { ...read(), update: (book) => write(book), restore: (book) => write(book, true) }
})

// A dialog previews the immutable book it opened with. A storage event
// must invalidate that preview rather than replacing the user's draft.
export function useBookSnapshot() {
  const book = useKitchen((state) => state.book)
  const [base] = useState(book)
  return { base, stale: book !== base }
}

export function watchBook() {
  function sync(e: StorageEvent) {
    if ((e.key === storageKey || e.key === null) && !useKitchen.getState().warning)
      useKitchen.setState(read())
  }
  window.addEventListener('storage', sync)
  return () => window.removeEventListener('storage', sync)
}
