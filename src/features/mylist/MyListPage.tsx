import { useState } from 'react'
import { NAV_HEIGHT } from '@/components/BottomNav'
import { getStation } from '@/data'
import { dateLabel, STATE_LABEL } from '@/lib/format'
import type { PlaceState, PlaceStatusRecord } from '@/lib/types'

interface Props {
  statuses: PlaceStatusRecord[]
  tab: PlaceState
  onTab: (t: PlaceState) => void
  onOpen: (stationId: string) => void
  onState: (stationId: string, next: PlaceState | null) => void
}

const TABS: PlaceState[] = ['stock', 'visited', 'ban']

const EMPTY: Record<PlaceState, string> = {
  stock: 'まだストックはありません。候補一覧の「ストック」で追加できます。',
  visited: 'まだ「行った」駅はありません。',
  ban: 'BANした駅はありません。',
}

export function MyListPage({ statuses, tab, onTab, onOpen, onState }: Props) {
  const rows = statuses.filter((s) => s.state === tab).sort((a, b) => b.stateChangedAt - a.stateChangedAt)
  return (
    <div className="space-y-3 p-4" style={{ paddingBottom: NAV_HEIGHT + 96 }}>
      <h1 className="pt-2 text-xl font-black text-teal-800">マイリスト</h1>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200 p-1" role="tablist">
        {TABS.map((t) => {
          const n = statuses.filter((s) => s.state === t).length
          return (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => onTab(t)}
              className={`min-h-11 rounded-lg text-sm font-bold ${tab === t ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-600'}`}
            >
              {STATE_LABEL[t]}（{n}）
            </button>
          )
        })}
      </div>

      {rows.length === 0 && <p className="rounded-2xl bg-white p-5 text-sm text-slate-600 shadow-sm">{EMPTY[tab]}</p>}

      <ul className="space-y-2">
        {rows.map((r) => (
          <Row key={r.stationId} record={r} onOpen={onOpen} onState={onState} />
        ))}
      </ul>
    </div>
  )
}

function Row({
  record,
  onOpen,
  onState,
}: {
  record: PlaceStatusRecord
  onOpen: (id: string) => void
  onState: (id: string, next: PlaceState | null) => void
}) {
  const station = getStation(record.stationId)
  const [busy, setBusy] = useState(false)
  const act = (next: PlaceState | null) => {
    if (busy) return
    setBusy(true)
    onState(record.stationId, next)
    window.setTimeout(() => setBusy(false), 300)
  }
  const label = station ? station.name : `データにない駅（${record.stationId}）`
  return (
    <li className="flex items-center gap-2 rounded-2xl bg-white p-2 pl-4 shadow-sm">
      <button
        type="button"
        disabled={!station}
        onClick={() => onOpen(record.stationId)}
        className="min-h-11 min-w-0 flex-1 text-left"
      >
        <div className="font-bold text-slate-900">{label}</div>
        <div className="text-xs text-slate-500">
          {station?.area ? `${station.area}・` : ''}
          {dateLabel(record.stateChangedAt)}
        </div>
        {record.memo && <div className="truncate text-sm text-slate-600">📝 {record.memo}</div>}
      </button>
      {record.state === 'stock' && station && (
        <button
          type="button"
          onClick={() => act('visited')}
          className="min-h-11 shrink-0 rounded-full bg-teal-700 px-3 text-sm font-bold text-white"
          aria-label={`${label}を「行った」にする`}
        >
          行った
        </button>
      )}
      <button
        type="button"
        onClick={() => act(null)}
        className="min-h-11 shrink-0 rounded-full border border-slate-300 px-3 text-sm font-semibold text-slate-600"
        aria-label={`${label}の${record.state ? STATE_LABEL[record.state] : ''}を解除`}
      >
        解除
      </button>
    </li>
  )
}
