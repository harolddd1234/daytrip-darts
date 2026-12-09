import { useCallback, useEffect, useState } from 'react'

export type View = 'home' | 'results' | 'detail' | 'mylist'

export interface Nav {
  view: View
  detailId?: string
  detailFrom?: 'results' | 'mylist'
}

interface HistState extends Nav {
  /** この画面がアプリ内で何回目の遷移か。0 ならアプリ内に戻り先がない */
  depth: number
}

function readState(state: unknown): HistState {
  const s = state as Partial<HistState> | null
  if (s && typeof s.view === 'string') return { depth: 0, ...s } as HistState
  return { view: 'home', depth: 0 }
}

/**
 * 画面の切り替えをブラウザ履歴に積む。スマホの「戻る」操作で前の画面に戻れる
 * （アプリが閉じない）。再読み込み後は history.state から画面を復元する。
 */
export function useHistoryView() {
  const [nav, setNav] = useState<HistState>(() => readState(window.history.state))

  useEffect(() => {
    if (!window.history.state) window.history.replaceState({ view: 'home', depth: 0 }, '')
    const onPop = (e: PopStateEvent) => setNav(readState(e.state))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = useCallback((next: Nav) => {
    const depth = readState(window.history.state).depth + 1
    const state: HistState = { ...next, depth }
    window.history.pushState(state, '')
    setNav(state)
  }, [])

  /** 画面内の「← 戻る」。アプリ内に戻り先が無ければ fallback へ。 */
  const back = useCallback(
    (fallback: Nav) => {
      if (readState(window.history.state).depth > 0) window.history.back()
      else navigate(fallback)
    },
    [navigate],
  )

  return { nav, navigate, back }
}
