import { Slider } from '@/components/Slider'
import { ORIGINS } from '@/data/origins'
import type { RelaxCounts } from '@/lib/dart'
import { crowdLabel, relaxHint, TAG_LABEL, WALKING_LABEL, yen } from '@/lib/format'
import {
  BUDGET_MAX,
  BUDGET_MIN,
  BUDGET_STEP,
  CROWD_MAX,
  CROWD_MIN,
  MINUTES_MAX,
  MINUTES_MIN,
  MINUTES_STEP,
} from '@/lib/normalize'
import type { Mode, Settings, Tag, Walking } from '@/lib/types'
import { NAV_HEIGHT } from '@/components/BottomNav'

export const HOME_FOOTER_HEIGHT = 92

interface Props {
  settings: Settings
  onChange: (s: Settings) => void
  matchCount: number
  relax: RelaxCounts | null
  onThrow: () => void
}

const MODE_LABEL: Record<Mode, string> = { train: '電車', bus: 'バス' }

function chip(on: boolean) {
  return `min-h-11 rounded-full border px-4 text-sm font-semibold ${on ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-700'}`
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="mb-3 text-sm font-bold text-slate-500">{title}</h2>
      <div className="space-y-5">{children}</div>
    </section>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center justify-between gap-3">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-6 accent-teal-700"
      />
    </label>
  )
}

export function HomePage({ settings, onChange, matchCount, relax, onThrow }: Props) {
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => onChange({ ...settings, [key]: value })

  const toggleMode = (m: Mode) => {
    const has = settings.modes.includes(m)
    if (has && settings.modes.length === 1) return // 最後の1つは外せない
    set('modes', has ? settings.modes.filter((x) => x !== m) : (['train', 'bus'] as Mode[]).filter((x) => x === m || settings.modes.includes(x)))
  }
  const toggleTag = (t: Tag) => {
    const has = settings.focusTags.includes(t)
    set('focusTags', has ? settings.focusTags.filter((x) => x !== t) : [...settings.focusTags, t])
  }

  const hints = relax ? relaxHint(relax) : []

  return (
    <div className="space-y-4 p-4" style={{ paddingBottom: HOME_FOOTER_HEIGHT + NAV_HEIGHT + 24 }}>
      <header className="pt-2">
        <h1 className="text-2xl font-black text-teal-800">🎯 日帰りダーツ</h1>
        <p className="text-sm text-slate-500">条件を決めて、ダーツを投げよう</p>
      </header>

      <Section title="基本の条件">
        <div>
          <div className="mb-2 text-sm font-semibold text-slate-600">出発駅</div>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="出発駅">
            {ORIGINS.map((o) => (
              <button
                key={o.id}
                type="button"
                aria-pressed={settings.originId === o.id}
                onClick={() => set('originId', o.id)}
                className={`min-h-12 rounded-xl border text-base font-bold ${settings.originId === o.id ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-700'}`}
              >
                {o.name}
              </button>
            ))}
          </div>
        </div>

        <Slider
          id="budget"
          label="予算（往復）"
          value={settings.budget}
          min={BUDGET_MIN}
          max={BUDGET_MAX}
          step={BUDGET_STEP}
          valueText={`往復 ${yen(settings.budget)}まで`}
          onChange={(v) => set('budget', v)}
          stepButtons
        />
        <Slider
          id="minutes"
          label="移動時間（片道）"
          value={settings.maxMinutes}
          min={MINUTES_MIN}
          max={MINUTES_MAX}
          step={MINUTES_STEP}
          valueText={`片道 ${settings.maxMinutes}分まで`}
          onChange={(v) => set('maxMinutes', v)}
          minLabel={`${MINUTES_MIN}分`}
          maxLabel={`${MINUTES_MAX}分`}
        />
        <Slider
          id="crowd"
          label="人混み回避"
          value={settings.crowdAvoid}
          min={CROWD_MIN}
          max={CROWD_MAX}
          step={1}
          valueText={`${crowdLabel(settings.crowdAvoid)}（${settings.crowdAvoid}）`}
          onChange={(v) => set('crowdAvoid', v)}
          minLabel="← 定番の人気駅"
          maxLabel="空いている穴場 →"
        />

        <div>
          <div className="mb-2 text-sm font-semibold text-slate-600">交通手段</div>
          <div className="flex gap-2" role="group" aria-label="交通手段">
            {(['train', 'bus'] as Mode[]).map((m) => {
              const on = settings.modes.includes(m)
              const locked = on && settings.modes.length === 1
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={on}
                  aria-disabled={locked}
                  title={locked ? '最後の1つは外せません' : undefined}
                  onClick={() => toggleMode(m)}
                  className={chip(on)}
                >
                  {on ? '✓ ' : ''}
                  {MODE_LABEL[m]}
                </button>
              )
            })}
          </div>
          {settings.modes.length === 1 && <p className="mt-1 text-xs text-slate-500">最後の1つは外せません</p>}
        </div>
      </Section>

      <Section title="こだわり条件">
        <div>
          <div className="mb-2 text-sm font-semibold text-slate-600">重視すること（複数可）</div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="重視すること">
            {(Object.keys(TAG_LABEL) as Tag[]).map((t) => (
              <button key={t} type="button" aria-pressed={settings.focusTags.includes(t)} onClick={() => toggleTag(t)} className={chip(settings.focusTags.includes(t))}>
                {TAG_LABEL[t]}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 text-sm font-semibold text-slate-600">歩く量</div>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="歩く量">
            {(Object.keys(WALKING_LABEL) as Walking[]).map((w) => (
              <button key={w} type="button" aria-pressed={settings.walking === w} onClick={() => set('walking', w)} className={chip(settings.walking === w)}>
                {WALKING_LABEL[w]}
              </button>
            ))}
          </div>
        </div>
        <Toggle label="季節を考慮する" checked={settings.considerSeason} onChange={(v) => set('considerSeason', v)} />
        <Toggle label="行ったことのある駅を除外" checked={settings.excludeVisited} onChange={(v) => set('excludeVisited', v)} />
      </Section>

      <div
        className="fixed inset-x-0 z-10 border-t border-slate-200 bg-white/95 backdrop-blur"
        style={{ bottom: `calc(${NAV_HEIGHT}px + env(safe-area-inset-bottom))` }}
      >
        <div className="mx-auto max-w-md px-4 py-2" style={{ minHeight: HOME_FOOTER_HEIGHT }}>
          <p className="mb-1.5 text-center text-sm text-slate-600" aria-live="polite">
            {matchCount > 0 ? (
              <>
                この条件で <strong className="text-teal-800">{matchCount}駅</strong>
              </>
            ) : (
              <span className="text-rose-600">
                条件に合う駅がありません{hints.length > 0 ? `（${hints[0]}）` : ''}
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={onThrow}
            disabled={matchCount === 0}
            className="min-h-13 w-full rounded-2xl bg-teal-700 text-lg font-black text-white shadow-md active:bg-teal-800 disabled:bg-slate-300"
          >
            🎯 ダーツを投げる
          </button>
        </div>
      </div>
    </div>
  )
}
