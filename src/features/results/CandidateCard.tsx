import { StatusButtons } from '@/components/StatusButtons'
import type { Pick } from '@/lib/dart'
import { yen } from '@/lib/format'
import type { PlaceState } from '@/lib/types'

const BADGE: Record<PlaceState, string> = { stock: 'ストック中', visited: '行った', ban: 'BAN済み' }

interface Props {
  pick: Pick
  state: PlaceState | null
  index: number
  onOpen: () => void
  onState: (next: PlaceState | null) => void
}

export function CandidateCard({ pick, state, index, onOpen, onState }: Props) {
  const { station, route } = pick
  const dim = state === 'ban' || state === 'visited'
  return (
    <article className="animate-dart-in rounded-2xl bg-white shadow-sm" style={{ animationDelay: `${index * 60}ms` }}>
      <button type="button" onClick={onOpen} className={`block w-full p-4 text-left ${dim ? 'opacity-50' : ''}`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-xs text-slate-500">{station.area}</div>
            <h3 className="text-xl font-black text-slate-900">{station.name}</h3>
          </div>
          <div className="flex flex-col items-end gap-1">
            {state && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${state === 'ban' ? 'bg-rose-100 text-rose-700' : state === 'stock' ? 'bg-amber-100 text-amber-800' : 'bg-teal-100 text-teal-800'}`}
              >
                {BADGE[state]}
              </span>
            )}
            <span className="text-xs text-slate-500">穴場度 {station.hiddenGem}/10</span>
          </div>
        </div>
        <dl className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
          <div>
            <dt className="sr-only">運賃</dt>
            <dd>
              <span className="text-lg font-bold text-teal-800">約{yen(route.fare * 2)}</span>
              <span className="text-xs text-slate-500">（往復・片道{yen(route.fare)}）</span>
            </dd>
          </div>
          <div>
            <dt className="sr-only">所要時間</dt>
            <dd>片道 約{route.minutes}分</dd>
          </div>
          <div>
            <dt className="sr-only">乗換</dt>
            <dd>乗換{route.transfers}回{route.modes.includes('bus') ? '・バスあり' : ''}</dd>
          </div>
        </dl>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {station.highlights.map((h) => (
            <li key={h} className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700">
              {h}
            </li>
          ))}
        </ul>
        <div className="mt-2 text-right text-xs font-semibold text-teal-700">詳しく見る ›</div>
      </button>
      <div className="border-t border-slate-100 px-4 py-3">
        <StatusButtons state={state} onChange={onState} stationName={station.name} />
      </div>
    </article>
  )
}
