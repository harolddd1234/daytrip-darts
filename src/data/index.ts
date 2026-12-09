// 同梱データ（読み取り専用）。JSON は import でバンドルに含める（PWAのオフラインキャッシュに入る）。
// 駅IDは一度決めたら変えない（placeStatus・suggestionLog が駅IDで参照する）。
import type { OriginId, Route, Station } from '@/lib/types'
import stationsJson from './stations.json'
import routesJson from './routes.json'

/** データの版。データを差し替えたら上げる（suggestionLog に記録）。 */
export const DATA_VERSION = 1

export const STATIONS = stationsJson as Station[]
export const ROUTES = routesJson as Route[]

const stationById = new Map(STATIONS.map((s) => [s.id, s]))

/** 駅が同梱データにない場合（削除・改名）は undefined。呼び出し側で必ず扱う。 */
export function getStation(id: string): Station | undefined {
  return stationById.get(id)
}

export function getRoutes(originId: OriginId, stationId: string, routes: Route[] = ROUTES): Route[] {
  return routes.filter((r) => r.originId === originId && r.stationId === stationId)
}

/** 表示用の代表経路（運賃が最安のもの）。無ければ undefined。 */
export function getBestRoute(originId: OriginId, stationId: string): Route | undefined {
  return cheapest(getRoutes(originId, stationId))
}

export function cheapest(routes: Route[]): Route | undefined {
  let best: Route | undefined
  for (const r of routes) {
    if (!best || r.fare < best.fare || (r.fare === best.fare && r.minutes < best.minutes)) best = r
  }
  return best
}
