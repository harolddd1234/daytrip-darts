import type { PlaceState } from '@/lib/types'

interface Props {
  state: PlaceState | null
  onChange: (next: PlaceState | null) => void
  stationName: string
}

const base =
  'min-h-11 rounded-full px-4 text-sm font-semibold border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600'

/** ストック・行った・BAN。押されているボタンをもう一度押すと解除。 */
export function StatusButtons({ state, onChange, stationName }: Props) {
  const toggle = (s: PlaceState) => onChange(state === s ? null : s)
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-pressed={state === 'stock'}
        aria-label={`${stationName}をストック`}
        onClick={() => toggle('stock')}
        className={`${base} ${state === 'stock' ? 'bg-amber-500 border-amber-500 text-white' : 'bg-white border-slate-300 text-slate-700'}`}
      >
        {state === 'stock' ? '★ ストック中' : '☆ ストック'}
      </button>
      <button
        type="button"
        aria-pressed={state === 'visited'}
        aria-label={`${stationName}に行った`}
        onClick={() => toggle('visited')}
        className={`${base} ${state === 'visited' ? 'bg-teal-700 border-teal-700 text-white' : 'bg-white border-slate-300 text-slate-700'}`}
      >
        {state === 'visited' ? '✓ 行った' : '行った'}
      </button>
      <button
        type="button"
        aria-pressed={state === 'ban'}
        aria-label={`${stationName}をBAN`}
        onClick={() => toggle('ban')}
        className={`${base} ml-auto ${state === 'ban' ? 'bg-rose-600 border-rose-600 text-white' : 'bg-white border-rose-300 text-rose-600'}`}
      >
        {state === 'ban' ? 'BAN済み' : 'BAN'}
      </button>
    </div>
  )
}
