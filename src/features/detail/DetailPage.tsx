import { useEffect, useRef, useState } from 'react'
import { StatusButtons } from '@/components/StatusButtons'
import { getBestRoute, getStation } from '@/data'
import { originName } from '@/data/origins'
import { mapUrl, transitUrl } from '@/lib/links'
import { SEASON_LABEL } from '@/lib/season'
import { TAG_LABEL, WALKING_LABEL, yen } from '@/lib/format'
import type { OriginId, PlaceState, PlaceStatusRecord } from '@/lib/types'
import { NAV_HEIGHT } from '@/components/BottomNav'

interface Props {
  stationId: string
  originId: OriginId
  record: PlaceStatusRecord | undefined
  backLabel: string
  onBack: () => void
  onState: (next: PlaceState | null) => void
  onMemo: (memo: string) => void
}

const MEMO_DEBOUNCE_MS = 600

export function DetailPage({ stationId, originId, record, backLabel, onBack, onState, onMemo }: Props) {
  const station = getStation(stationId)
  const route = getBestRoute(originId, stationId)
  const [memo, setMemo] = useState(record?.memo ?? '')
  const timer = useRef<number | undefined>(undefined)
  const pending = useRef<string | null>(null)
  const onMemoRef = useRef(onMemo)
  useEffect(() => {
    onMemoRef.current = onMemo
  }, [onMemo])

  // 「元に戻す」などで保存値が変わったら、入力中でなければ表示を合わせる
  const saved = record?.memo ?? ''
  useEffect(() => {
    if (pending.current === null) setMemo(saved)
  }, [saved])

  const flush = () => {
    window.clearTimeout(timer.current)
    if (pending.current !== null) {
      onMemoRef.current(pending.current)
      pending.current = null
    }
  }
  // 画面を離れるとき・アプリを裏に回すときも保存する
  useEffect(() => {
    const onHide = () => flush()
    window.addEventListener('pagehide', onHide)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', onHide)
      flush()
    }
  }, [])

  const changeMemo = (v: string) => {
    setMemo(v)
    pending.current = v
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(flush, MEMO_DEBOUNCE_MS)
  }

  const backBtn = (
    <button type="button" onClick={onBack} className="min-h-11 pr-3 text-sm font-bold text-teal-700">
      ← {backLabel}
    </button>
  )

  if (!station) {
    return (
      <div className="space-y-3 p-4">
        {backBtn}
        <p className="rounded-2xl bg-white p-5 shadow-sm">この駅（{stationId}）はアプリのデータにありません。</p>
      </div>
    )
  }

  const external = 'flex min-h-12 flex-1 items-center justify-center gap-1 rounded-xl border border-teal-700 bg-white font-bold text-teal-800'

  return (
    <div className="space-y-4 p-4" style={{ paddingBottom: NAV_HEIGHT + 96 }}>
      {backBtn}
      <header>
        <div className="text-sm text-slate-500">{station.area}</div>
        <h1 className="text-3xl font-black text-slate-900">{station.name}</h1>
        <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
          {station.tags.map((t) => (
            <span key={t} className="rounded-full bg-teal-50 px-2 py-0.5 font-semibold text-teal-800">
              {TAG_LABEL[t]}
            </span>
          ))}
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">歩く量 {WALKING_LABEL[station.walking]}</span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">穴場度 {station.hiddenGem}/10</span>
        </div>
      </header>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-sm font-bold text-slate-500">{originName(originId)}から（目安）</h2>
        {route ? (
          <p className="mt-1">
            <span className="text-xl font-bold text-teal-800">約{yen(route.fare * 2)}</span>
            <span className="text-sm text-slate-500">（往復・片道{yen(route.fare)}）</span>
            <span className="ml-2 text-sm">
              片道 約{route.minutes}分・乗換{route.transfers}回{route.modes.includes('bus') ? '・バスあり' : ''}
            </span>
          </p>
        ) : (
          <p className="mt-1 text-sm text-slate-600">この出発駅からの目安データなし</p>
        )}
        <p className="mt-2 text-xs text-slate-500">運賃・時間はアプリ内の目安です。出発前に乗換案内で確認してください。</p>
        <div className="mt-3 flex gap-2">
          <a className={external} href={transitUrl(originName(originId), station.name)} target="_blank" rel="noopener noreferrer">
            乗換案内で確認 <span aria-hidden>↗</span>
          </a>
          <a className={external} href={mapUrl(station.lat, station.lng)} target="_blank" rel="noopener noreferrer">
            地図で見る <span aria-hidden>↗</span>
          </a>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-sm font-bold text-slate-500">どんなところ？</h2>
        <p className="mt-1 leading-relaxed">{station.description}</p>
        <h3 className="mt-3 text-sm font-bold text-slate-500">見どころ</h3>
        <ul className="mt-1 list-disc pl-5">
          {station.highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
        {(station.seasonalNote || station.seasons.length > 0) && (
          <>
            <h3 className="mt-3 text-sm font-bold text-slate-500">
              季節のおすすめ{station.seasons.length > 0 ? `（${station.seasons.map((s) => SEASON_LABEL[s]).join('・')}）` : ''}
            </h3>
            {station.seasonalNote && <p className="mt-1">{station.seasonalNote}</p>}
          </>
        )}
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <StatusButtons state={record?.state ?? null} onChange={onState} stationName={station.name} />
        <label htmlFor="memo" className="mt-4 block text-sm font-bold text-slate-500">
          メモ
        </label>
        <textarea
          id="memo"
          value={memo}
          onChange={(e) => changeMemo(e.target.value)}
          onBlur={flush}
          rows={3}
          placeholder="行きたい店、行った感想など"
          className="mt-1 w-full rounded-xl border border-slate-300 p-3"
        />
      </section>
    </div>
  )
}
