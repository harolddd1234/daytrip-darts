// Shared types. Spec: docs/app_specification.md (4章・5章)

export type OriginId = 'shinjuku' | 'komagome'
export type Tag = 'sightseeing' | 'food' | 'activity'
export type Walking = 'low' | 'mid' | 'high'
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export type Mode = 'train' | 'bus'
export type PlaceState = 'ban' | 'visited' | 'stock'

export interface Origin {
  id: OriginId
  name: string
}

/** 候補駅マスタ（同梱データ、読み取り専用）。id は一度決めたら変えない。 */
export interface Station {
  id: string
  name: string
  area: string
  lat: number
  lng: number
  tags: Tag[]
  walking: Walking
  hiddenGem: number
  seasons: Season[]
  highlights: string[]
  description: string
  seasonalNote?: string
}

/** 経路の目安（同梱データ）。1組（出発駅×到着駅）に複数本あってよい。 */
export interface Route {
  originId: OriginId
  stationId: string
  fare: number
  minutes: number
  transfers: number
  modes: Mode[]
}

export interface Settings {
  originId: OriginId
  modes: Mode[]
  budget: number
  maxMinutes: number
  crowdAvoid: number
  focusTags: Tag[]
  walking: Walking
  considerSeason: boolean
  excludeVisited: boolean
}

export interface PlaceStatusRecord {
  stationId: string
  state: PlaceState | null
  /** 状態を変えた日時（ms）。メモの編集では変わらない。 */
  stateChangedAt: number
  memo: string
}

export interface SuggestionLogRecord {
  id?: number
  createdAt: number
  originId: OriginId
  settings: Settings
  stationIds: string[]
  dataVersion: number
}
