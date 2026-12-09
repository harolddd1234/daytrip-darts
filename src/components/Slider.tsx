interface Props {
  id: string
  label: string
  value: number
  min: number
  max: number
  step: number
  valueText: string
  onChange: (v: number) => void
  minLabel?: string
  maxLabel?: string
  /** −／＋ ボタンで step ずつ動かす */
  stepButtons?: boolean
}

export function Slider({ id, label, value, min, max, step, valueText, onChange, minLabel, maxLabel, stepButtons }: Props) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v))
  const stepBtn =
    'size-11 shrink-0 rounded-full border border-slate-300 bg-white text-xl font-bold text-slate-700 disabled:opacity-30'
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-slate-600">
          {label}
        </label>
        <span className="text-lg font-bold text-teal-800">{valueText}</span>
      </div>
      <div className="mt-1 flex items-center gap-3">
        {stepButtons && (
          <button
            type="button"
            className={stepBtn}
            aria-label={`${label}を減らす`}
            disabled={value <= min}
            onClick={() => onChange(clamp(value - step))}
          >
            −
          </button>
        )}
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={valueText}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-11 w-full accent-teal-700"
        />
        {stepButtons && (
          <button
            type="button"
            className={stepBtn}
            aria-label={`${label}を増やす`}
            disabled={value >= max}
            onClick={() => onChange(clamp(value + step))}
          >
            ＋
          </button>
        )}
      </div>
      {(minLabel || maxLabel) && (
        <div className="flex justify-between text-xs text-slate-500">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      )}
    </div>
  )
}
