import type { Mode, OriginId, Season, Settings, Tag, Walking } from './types'

export const BUDGET_MIN = 500
export const BUDGET_MAX = 5000
export const BUDGET_STEP = 100
export const MINUTES_MIN = 30
export const MINUTES_MAX = 120
export const MINUTES_STEP = 10
export const CROWD_MIN = 0
export const CROWD_MAX = 10

export const DEFAULT_SETTINGS: Settings = {
  originId: 'shinjuku',
  modes: ['train', 'bus'],
  budget: 2000,
  maxMinutes: 90,
  crowdAvoid: 5,
  focusTags: [],
  walking: 'mid',
  considerSeason: true,
  excludeVisited: true,
}

const ORIGIN_IDS: OriginId[] = ['shinjuku', 'komagome']
const MODES: Mode[] = ['train', 'bus']
const TAGS: Tag[] = ['sightseeing', 'food', 'activity']
const WALKING: Walking[] = ['low', 'mid', 'high']
export const ALL_SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']

function clampStep(v: unknown, min: number, max: number, step: number, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback
  const stepped = Math.round((v - min) / step) * step + min
  return Math.min(max, Math.max(min, stepped))
}

function pickList<T extends string>(v: unknown, allowed: T[]): T[] | undefined {
  if (!Array.isArray(v)) return undefined
  // 決められた値だけを、決められた順で、重複なく残す
  return allowed.filter((a) => v.includes(a))
}

/**
 * 保存されていた設定（古い・壊れた・項目が足りない可能性あり）を、
 * 常に正しい Settings に直す。分からない値は初期値に戻す。
 */
export function normalizeSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const d = DEFAULT_SETTINGS
  const modes = pickList(r.modes, MODES)
  return {
    originId: ORIGIN_IDS.includes(r.originId as OriginId) ? (r.originId as OriginId) : d.originId,
    // 交通手段は最後の1つを外せない（空なら初期値に戻す）
    modes: modes && modes.length > 0 ? modes : [...d.modes],
    budget: clampStep(r.budget, BUDGET_MIN, BUDGET_MAX, BUDGET_STEP, d.budget),
    maxMinutes: clampStep(r.maxMinutes, MINUTES_MIN, MINUTES_MAX, MINUTES_STEP, d.maxMinutes),
    crowdAvoid: clampStep(r.crowdAvoid, CROWD_MIN, CROWD_MAX, 1, d.crowdAvoid),
    focusTags: pickList(r.focusTags, TAGS) ?? [...d.focusTags],
    walking: WALKING.includes(r.walking as Walking) ? (r.walking as Walking) : d.walking,
    considerSeason: typeof r.considerSeason === 'boolean' ? r.considerSeason : d.considerSeason,
    excludeVisited: typeof r.excludeVisited === 'boolean' ? r.excludeVisited : d.excludeVisited,
  }
}
