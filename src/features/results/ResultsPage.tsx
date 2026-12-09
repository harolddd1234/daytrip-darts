import { NAV_HEIGHT } from '@/components/BottomNav'
import type { DartResult } from '@/lib/dart'
import { relaxHint } from '@/lib/format'
import type { PlaceState } from '@/lib/types'
import { CandidateCard } from './CandidateCard'

export const RESULTS_FOOTER_HEIGHT = 68

interface Props {
  result: DartResult
  originName: string
  stateOf: (stationId: string) => PlaceState | null
  onOpen: (stationId: string) => void
  onState: (stationId: string, next: PlaceState | null) => void
  onRethrow: () => void
  onEditConditions: () => void
}

export function ResultsPage({ result, originName, stateOf, onOpen, onState, onRethrow, onEditConditions }: Props) {
  const { picks } = result
  const hints = result.relax ? relaxHint(result.relax) : []
  return (
    <div className="space-y-3 p-4" style={{ paddingBottom: RESULTS_FOOTER_HEIGHT + NAV_HEIGHT + 24 }}>
      <header className="pt-2">
        <h1 className="text-xl font-black text-teal-800">ダーツが刺さった駅</h1>
        <p className="text-xs text-slate-500">{originName}発・運賃と時間は目安です（出発前に乗換案内で確認を）</p>
      </header>

      {picks.length === 0 && (
        <div className="rounded-2xl bg-white p-5 text-center shadow-sm">
          {result.exhausted ? (
            <p className="font-semibold text-slate-700">この条件の候補はすべて出しました。条件を変えてみてください。</p>
          ) : (
            <>
              <p className="font-semibold text-slate-700">条件に合う駅がありません。</p>
              {hints.length > 0 && (
                <ul className="mt-2 text-sm text-slate-600">
                  {hints.map((h) => (
                    <li key={h}>・{h}</li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}

      {picks.length > 0 && picks.length < 3 && (
        <p className="text-sm text-slate-600">条件に合うのは{picks.length}駅でした。</p>
      )}

      {picks.map((p, i) => (
        <CandidateCard
          key={p.station.id}
          pick={p}
          index={i}
          state={stateOf(p.station.id)}
          onOpen={() => onOpen(p.station.id)}
          onState={(next) => onState(p.station.id, next)}
        />
      ))}

      <div
        className="fixed inset-x-0 z-10 border-t border-slate-200 bg-white/95 backdrop-blur"
        style={{ bottom: `calc(${NAV_HEIGHT}px + env(safe-area-inset-bottom))` }}
      >
        <div className="mx-auto flex max-w-md gap-2 px-4 py-2" style={{ minHeight: RESULTS_FOOTER_HEIGHT }}>
          <button
            type="button"
            onClick={onEditConditions}
            className="min-h-13 flex-1 rounded-2xl border border-slate-300 bg-white font-bold text-slate-700"
          >
            条件を変える
          </button>
          <button
            type="button"
            onClick={onRethrow}
            disabled={picks.length === 0}
            className="min-h-13 flex-[1.4] rounded-2xl bg-teal-700 font-black text-white shadow-md active:bg-teal-800 disabled:bg-slate-300"
          >
            🎯 投げ直す
          </button>
        </div>
      </div>
    </div>
  )
}
