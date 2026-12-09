import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { BottomNav, NAV_HEIGHT } from '@/components/BottomNav'
import { UndoToast, type ToastState } from '@/components/UndoToast'
import { ROUTES, STATIONS } from '@/data'
import { originName } from '@/data/origins'
import { getAllStatuses, restore, setMemo, setState } from '@/db/placeStatus'
import { getSettings, saveSettings } from '@/db/settings'
import { addLog, recentStationIds } from '@/db/suggestionLog'
import { DetailPage } from '@/features/detail/DetailPage'
import { HOME_FOOTER_HEIGHT, HomePage } from '@/features/home/HomePage'
import { MyListPage } from '@/features/mylist/MyListPage'
import { RESULTS_FOOTER_HEIGHT, ResultsPage } from '@/features/results/ResultsPage'
import { useHistoryView } from '@/hooks/useHistoryView'
import { countMatches, relaxCounts, throwDarts, type DartResult } from '@/lib/dart'
import { stateMessage } from '@/lib/format'
import type { PlaceState, PlaceStatusRecord, Settings } from '@/lib/types'

const SAVE_DEBOUNCE_MS = 300
const TOAST_MS = 5000
const EMPTY: PlaceStatusRecord[] = []

function App() {
  const { nav, navigate, back } = useHistoryView()
  const [settings, setSettings] = useState<Settings | null>(null)
  const [result, setResult] = useState<DartResult | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)
  const [myListTab, setMyListTab] = useState<PlaceState>('stock')
  const statuses = useLiveQuery(() => getAllStatuses(), []) ?? EMPTY
  const resultsScrollY = useRef(0)

  // 設定は起動時に1回だけ読む。読み終わるまでフォームを出さない（初期値で上書きしないため）
  useEffect(() => {
    getSettings().then(setSettings)
  }, [])

  // 設定の保存: 変更を間引いて設定全体を保存。アプリを裏に回すときにも保存する
  const pendingSave = useRef<Settings | null>(null)
  const saveTimer = useRef<number | undefined>(undefined)
  const flushSettings = useCallback(() => {
    window.clearTimeout(saveTimer.current)
    if (pendingSave.current) {
      void saveSettings(pendingSave.current)
      pendingSave.current = null
    }
  }, [])
  useEffect(() => {
    const onHide = () => flushSettings()
    window.addEventListener('pagehide', onHide)
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pointerup', onHide)
    return () => {
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pointerup', onHide)
    }
  }, [flushSettings])
  const changeSettings = (s: Settings) => {
    setSettings(s)
    pendingSave.current = s
    window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(flushSettings, SAVE_DEBOUNCE_MS)
  }

  // トーストは5秒で消える
  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), TOAST_MS)
    return () => window.clearTimeout(t)
  }, [toast])

  const statusById = useMemo(() => new Map(statuses.map((s) => [s.stationId, s])), [statuses])
  const stateOf = (id: string) => statusById.get(id)?.state ?? null

  const changeState = async (stationId: string, next: PlaceState | null) => {
    const prev = await setState(stationId, next)
    setToast({
      key: Date.now(),
      message: stateMessage(next, prev?.state ?? null),
      onUndo: () => void restore(stationId, prev),
    })
  }

  const doThrow = async (s: Settings, excludeIds?: Set<string>) => {
    const [recentIds, current] = await Promise.all([recentStationIds(), getAllStatuses()])
    const r = throwDarts({
      settings: s,
      stations: STATIONS,
      routes: ROUTES,
      statuses: current,
      recentIds,
      excludeIds,
      now: new Date(),
      rng: Math.random,
    })
    if (r.picks.length > 0) {
      await addLog({ originId: s.originId, settings: s, stationIds: r.picks.map((p) => p.station.id) })
    }
    resultsScrollY.current = 0
    setResult(r)
    return r
  }

  // 画面が変わったら先頭へ。候補一覧に戻ったときは元の位置へ
  useEffect(() => {
    window.scrollTo(0, nav.view === 'results' ? resultsScrollY.current : 0)
  }, [nav.view, nav.detailId])
  const leaveResults = () => {
    if (nav.view === 'results') resultsScrollY.current = window.scrollY
  }

  if (!settings) return null

  const matchInput = { settings, stations: STATIONS, routes: ROUTES, statuses }
  const matchCount = countMatches(matchInput)
  const relax = matchCount === 0 ? relaxCounts(matchInput) : null

  let page: React.ReactNode
  let footer = 0
  let tab: 'darts' | 'mylist' = 'darts'
  const view = nav.view === 'results' && !result ? 'home' : nav.view

  if (view === 'results' && result) {
    footer = RESULTS_FOOTER_HEIGHT
    page = (
      <ResultsPage
        result={result}
        originName={originName(settings.originId)}
        stateOf={stateOf}
        onOpen={(id) => {
          leaveResults()
          navigate({ view: 'detail', detailId: id, detailFrom: 'results' })
        }}
        onState={changeState}
        onRethrow={async () => {
          await doThrow(settings, new Set(result.picks.map((p) => p.station.id)))
          window.scrollTo(0, 0)
        }}
        onEditConditions={() => navigate({ view: 'home' })}
      />
    )
  } else if (view === 'detail' && nav.detailId) {
    const from = nav.detailFrom ?? 'results'
    tab = from === 'mylist' ? 'mylist' : 'darts'
    page = (
      <DetailPage
        key={nav.detailId}
        stationId={nav.detailId}
        originId={settings.originId}
        record={statusById.get(nav.detailId)}
        backLabel={from === 'mylist' ? 'マイリストへ' : '一覧へ'}
        onBack={() => back({ view: from === 'results' && !result ? 'home' : from })}
        onState={(next) => changeState(nav.detailId!, next)}
        onMemo={(memo) => void setMemo(nav.detailId!, memo)}
      />
    )
  } else if (view === 'mylist') {
    tab = 'mylist'
    page = (
      <MyListPage
        statuses={statuses}
        tab={myListTab}
        onTab={setMyListTab}
        onOpen={(id) => navigate({ view: 'detail', detailId: id, detailFrom: 'mylist' })}
        onState={changeState}
      />
    )
  } else {
    footer = HOME_FOOTER_HEIGHT
    page = (
      <HomePage
        settings={settings}
        onChange={changeSettings}
        matchCount={matchCount}
        relax={relax}
        onThrow={async () => {
          flushSettings()
          await doThrow(settings)
          navigate({ view: 'results' })
        }}
      />
    )
  }

  return (
    <div className="pt-safe mx-auto min-h-svh max-w-md">
      <main>{page}</main>
      <UndoToast toast={toast} bottomOffset={NAV_HEIGHT + footer} onClose={() => setToast(null)} />
      <BottomNav
        active={tab}
        onDarts={() => {
          const target = result ? 'results' : 'home'
          if (nav.view !== target) navigate({ view: target })
        }}
        onMyList={() => {
          leaveResults()
          if (nav.view !== 'mylist') navigate({ view: 'mylist' })
        }}
      />
    </div>
  )
}

export default App
