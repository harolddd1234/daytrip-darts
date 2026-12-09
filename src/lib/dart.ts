// 候補の選び方（仕様書6章）。純粋関数のみ。データ・今日の日付・乱数はすべて引数で受け取る。
import { cheapest } from '@/data'
import { seasonOf } from './season'
import type { PlaceStatusRecord, Route, Settings, Station, Walking } from './types'

export const TOP_N = 10
export const PICK_MAX = 5
export const RECENT_PENALTY = 3

export interface DartInput {
  settings: Settings
  stations: Station[]
  routes: Route[]
  statuses: PlaceStatusRecord[]
  /** 直近5回の提示に出た駅（減点用） */
  recentIds?: Set<string>
  /** 投げ直しで外す駅（直前1回分） */
  excludeIds?: Set<string>
  now: Date
  /** [0,1) を返す乱数 */
  rng: () => number
}

export interface Pick {
  station: Station
  route: Route
  score: number
}

/** 「その条件だけをゆるめたら何駅になるか」 */
export interface RelaxCounts {
  budget: number
  time: number
  modes: number
  visited: number
}

export interface DartResult {
  picks: Pick[]
  /** 条件に合う駅の数（excludeIds を除いた後） */
  totalMatched: number
  /** 投げ直しで候補が尽きた（条件に合う駅はあるが、すべて直前に出した） */
  exhausted: boolean
  /** 条件に合う駅が0のときだけ */
  relax?: RelaxCounts
}

type Relax = keyof RelaxCounts | null

interface Candidate {
  station: Station
  route: Route
}

function routeOk(r: Route, s: Settings, relax: Relax): boolean {
  if (relax !== 'budget' && r.fare * 2 > s.budget) return false
  if (relax !== 'time' && r.minutes > s.maxMinutes) return false
  if (relax !== 'modes' && !r.modes.every((m) => s.modes.includes(m))) return false
  return true
}

function matchCandidates(input: DartInput, relax: Relax): Candidate[] {
  const { settings, stations, routes, statuses } = input
  const stateById = new Map(statuses.map((p) => [p.stationId, p.state]))
  const routesByStation = new Map<string, Route[]>()
  for (const r of routes) {
    if (r.originId !== settings.originId) continue
    const list = routesByStation.get(r.stationId)
    if (list) list.push(r)
    else routesByStation.set(r.stationId, [r])
  }
  const out: Candidate[] = []
  for (const station of stations) {
    const state = stateById.get(station.id)
    if (state === 'ban') continue // BANは常に除外
    if (relax !== 'visited' && settings.excludeVisited && state === 'visited') continue
    const route = cheapest((routesByStation.get(station.id) ?? []).filter((r) => routeOk(r, settings, relax)))
    if (route) out.push({ station, route })
  }
  return out
}

/** 条件入力画面の「この条件で◯駅」用 */
export function countMatches(input: Omit<DartInput, 'rng' | 'now' | 'recentIds' | 'excludeIds'>): number {
  return matchCandidates({ ...input, now: new Date(0), rng: Math.random }, null).length
}

/** 0件のとき、その条件だけゆるめたら何駅になるか */
export function relaxCounts(input: Omit<DartInput, 'rng' | 'now' | 'recentIds' | 'excludeIds'>): RelaxCounts {
  const full = { ...input, now: new Date(0), rng: Math.random }
  return {
    budget: matchCandidates(full, 'budget').length,
    time: matchCandidates(full, 'time').length,
    modes: matchCandidates(full, 'modes').length,
    visited: input.settings.excludeVisited ? matchCandidates(full, 'visited').length : 0,
  }
}

const WALK_INDEX: Record<Walking, number> = { low: 0, mid: 1, high: 2 }

/** 一致度（0〜10）＋人混み補正（±5）−直近減点（3）。範囲は −8〜15。 */
export function scoreStation(station: Station, settings: Settings, now: Date, recent: boolean): number {
  const focus = settings.focusTags
  const tagScore =
    focus.length === 0 ? 2.5 : (5 * focus.filter((t) => station.tags.includes(t)).length) / focus.length
  const walkDiff = Math.abs(WALK_INDEX[station.walking] - WALK_INDEX[settings.walking])
  const walkScore = walkDiff === 0 ? 3 : walkDiff === 1 ? 1.5 : 0
  let seasonScore = 1
  if (settings.considerSeason && station.seasons.length > 0) {
    seasonScore = station.seasons.includes(seasonOf(now)) ? 2 : 0
  }
  const crowd = ((settings.crowdAvoid - 5) / 5) * (station.hiddenGem - 5)
  const score = tagScore + walkScore + seasonScore + crowd - (recent ? RECENT_PENALTY : 0)
  return Number.isFinite(score) ? score : 0
}

/** スコア降順・同点は駅ID順で上位 TOP_N 件から、重み付きで重複なく最大 count 件を選ぶ。 */
export function drawWeighted<T extends { station: Station; score: number }>(
  scored: T[],
  rng: () => number,
  count = PICK_MAX,
): T[] {
  const sorted = [...scored].sort(
    (a, b) => b.score - a.score || (a.station.id < b.station.id ? -1 : a.station.id > b.station.id ? 1 : 0),
  )
  const pool = sorted.slice(0, TOP_N)
  if (pool.length === 0) return []
  const min = Math.min(...pool.map((p) => p.score))
  const weighted = pool.map((p) => ({ item: p, w: p.score - min + 1 }))
  const picks: T[] = []
  while (picks.length < count && weighted.length > 0) {
    const total = weighted.reduce((sum, x) => sum + x.w, 0)
    let target = rng() * total
    let idx = weighted.length - 1 // 丸め誤差で範囲外なら最後の要素
    for (let i = 0; i < weighted.length; i++) {
      target -= weighted[i].w
      if (target < 0) {
        idx = i
        break
      }
    }
    picks.push(weighted[idx].item)
    weighted.splice(idx, 1)
  }
  return picks
}

export function throwDarts(input: DartInput): DartResult {
  const matched = matchCandidates(input, null)
  const exclude = input.excludeIds ?? new Set<string>()
  const available = matched.filter((c) => !exclude.has(c.station.id))
  const recent = input.recentIds ?? new Set<string>()
  const scored = available.map((c) => ({
    ...c,
    score: scoreStation(c.station, input.settings, input.now, recent.has(c.station.id)),
  }))
  const picks = drawWeighted(scored, input.rng)
  return {
    picks,
    totalMatched: available.length,
    exhausted: matched.length > 0 && available.length === 0,
    relax: matched.length === 0 ? relaxCounts(input) : undefined,
  }
}
