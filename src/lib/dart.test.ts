import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from './normalize'
import { drawWeighted, scoreStation, throwDarts, countMatches, relaxCounts } from './dart'
import type { PlaceStatusRecord, Route, Settings, Station } from './types'

function st(id: string, over: Partial<Station> = {}): Station {
  return {
    id,
    name: id,
    area: 'x',
    lat: 35,
    lng: 139,
    tags: ['sightseeing'],
    walking: 'mid',
    hiddenGem: 5,
    seasons: [],
    highlights: ['a', 'b'],
    description: 'd',
    ...over,
  }
}
function rt(stationId: string, over: Partial<Route> = {}): Route {
  return { originId: 'shinjuku', stationId, fare: 500, minutes: 60, transfers: 0, modes: ['train'], ...over }
}
function status(stationId: string, state: PlaceStatusRecord['state']): PlaceStatusRecord {
  return { stationId, state, stateChangedAt: 0, memo: '' }
}
const S = (over: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...over })
const NOW = new Date(2026, 11, 9)
const fixed = (v: number) => () => v

function run(stations: Station[], routes: Route[], over: Partial<Parameters<typeof throwDarts>[0]> = {}) {
  return throwDarts({ settings: S(), stations, routes, statuses: [], now: NOW, rng: fixed(0), ...over })
}

describe('絞り込み', () => {
  it('往復運賃が予算以下（ちょうど同じは含む）', () => {
    const r = run([st('a'), st('b')], [rt('a', { fare: 1000 }), rt('b', { fare: 1001 })], {
      settings: S({ budget: 2000 }),
    })
    expect(r.picks.map((p) => p.station.id)).toEqual(['a'])
  })

  it('片道所要時間が上限以下（ちょうど同じは含む）', () => {
    const r = run([st('a'), st('b')], [rt('a', { minutes: 90 }), rt('b', { minutes: 91 })], {
      settings: S({ maxMinutes: 90 }),
    })
    expect(r.picks.map((p) => p.station.id)).toEqual(['a'])
  })

  it('選んだ交通手段だけで行ける経路に限る', () => {
    const r = run([st('a'), st('b')], [rt('a'), rt('b', { modes: ['train', 'bus'] })], {
      settings: S({ modes: ['train'] }),
    })
    expect(r.picks.map((p) => p.station.id)).toEqual(['a'])
  })

  it('別の出発駅の経路は使わない', () => {
    const r = run([st('a')], [rt('a', { originId: 'komagome' })])
    expect(r.picks).toEqual([])
  })

  it('複数経路のうち条件を満たす最安の経路を使う', () => {
    const r = run(
      [st('a')],
      [rt('a', { fare: 300, modes: ['train', 'bus'] }), rt('a', { fare: 600 }), rt('a', { fare: 400 })],
      { settings: S({ modes: ['train'] }) },
    )
    expect(r.picks[0].route.fare).toBe(400)
  })

  it('BANは常に除外、行ったはトグルで除外', () => {
    const stations = [st('a'), st('b'), st('c')]
    const routes = [rt('a'), rt('b'), rt('c')]
    const statuses = [status('a', 'ban'), status('b', 'visited'), status('c', 'stock')]
    const on = run(stations, routes, { statuses, settings: S({ excludeVisited: true }) })
    expect(on.picks.map((p) => p.station.id)).toEqual(['c'])
    const off = run(stations, routes, { statuses, settings: S({ excludeVisited: false }) })
    expect(off.picks.map((p) => p.station.id).sort()).toEqual(['b', 'c'])
  })

  it('投げ直しは直前の駅を外し、尽きたら exhausted', () => {
    const stations = [st('a'), st('b')]
    const routes = [rt('a'), rt('b')]
    const r = run(stations, routes, { excludeIds: new Set(['a']) })
    expect(r.picks.map((p) => p.station.id)).toEqual(['b'])
    const r2 = run(stations, routes, { excludeIds: new Set(['a', 'b']) })
    expect(r2.picks).toEqual([])
    expect(r2.exhausted).toBe(true)
    expect(r2.relax).toBeUndefined()
  })
})

describe('0件時の内訳', () => {
  it('その条件だけゆるめた駅数を返す', () => {
    const stations = [st('a'), st('b'), st('c')]
    const routes = [rt('a', { fare: 5000 }), rt('b', { minutes: 200 }), rt('c', { modes: ['bus'] })]
    const r = run(stations, routes, { settings: S({ modes: ['train'] }) })
    expect(r.picks).toEqual([])
    expect(r.exhausted).toBe(false)
    expect(r.relax).toEqual({ budget: 1, time: 1, modes: 1, visited: 0 })
  })

  it('行った除外をゆるめた数（トグルOFFなら0）', () => {
    const input = { stations: [st('a')], routes: [rt('a')], statuses: [status('a', 'visited')] }
    expect(relaxCounts({ ...input, settings: S({ excludeVisited: true }) }).visited).toBe(1)
    expect(relaxCounts({ ...input, settings: S({ excludeVisited: false }) }).visited).toBe(0)
  })

  it('countMatches は条件に合う駅数', () => {
    expect(countMatches({ settings: S(), stations: [st('a'), st('b')], routes: [rt('a')], statuses: [] })).toBe(1)
  })
})

describe('スコア', () => {
  it('人混み0は人気、10は穴場、5は差なし', () => {
    const popular = st('p', { hiddenGem: 0 })
    const gem = st('g', { hiddenGem: 10 })
    const sc = (lv: number, s: Station) => scoreStation(s, S({ crowdAvoid: lv }), NOW, false)
    expect(sc(0, popular)).toBeGreaterThan(sc(0, gem))
    expect(sc(10, gem)).toBeGreaterThan(sc(10, popular))
    expect(sc(5, gem)).toBe(sc(5, popular))
  })

  it('重視すること・歩く量・季節の一致度', () => {
    const s = st('a', { tags: ['food'], walking: 'high', seasons: ['winter'] })
    // 重視なし2.5 + 歩く量1段違い1.5 + 冬に一致2 = 6
    expect(scoreStation(s, S({ walking: 'mid' }), NOW, false)).toBe(6)
    // 重視food一致5 + 歩く量一致3 + 季節2 = 10
    expect(scoreStation(s, S({ focusTags: ['food'], walking: 'high' }), NOW, false)).toBe(10)
    // 重視2つのうち1つ一致2.5 + 歩く量正反対0 + 季節OFF1 = 3.5
    expect(
      scoreStation(s, S({ focusTags: ['food', 'activity'], walking: 'low', considerSeason: false }), NOW, false),
    ).toBe(3.5)
    // 季節ON・季節外は0、通年は1
    expect(scoreStation(s, S(), new Date(2026, 6, 1), false)).toBe(2.5 + 1.5 + 0)
    expect(scoreStation(st('b'), S(), NOW, false)).toBe(2.5 + 3 + 1)
  })

  it('直近の提示は減点', () => {
    const s = st('a')
    expect(scoreStation(s, S(), NOW, true)).toBe(scoreStation(s, S(), NOW, false) - 3)
  })

  it('スコアは −8〜15 に収まる', () => {
    const tagsList = [[], ['food'], ['sightseeing', 'food', 'activity']] as Settings['focusTags'][]
    for (const gemV of [0, 5, 10])
      for (const lv of [0, 5, 10])
        for (const w of ['low', 'mid', 'high'] as const)
          for (const focusTags of tagsList)
            for (const recent of [true, false]) {
              const v = scoreStation(
                st('a', { hiddenGem: gemV, walking: w, seasons: ['summer'] }),
                S({ crowdAvoid: lv, focusTags, walking: 'low' }),
                NOW,
                recent,
              )
              expect(v).toBeGreaterThanOrEqual(-8)
              expect(v).toBeLessThanOrEqual(15)
            }
  })
})

describe('抽選', () => {
  const items = (scores: number[]) => scores.map((score, i) => ({ station: st(`s${String(i).padStart(2, '0')}`), score }))

  it('上位10件からだけ選び、重複しない', () => {
    const list = items([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    for (const v of [0, 0.3, 0.6, 0.9999]) {
      const picks = drawWeighted(list, fixed(v))
      expect(picks).toHaveLength(5)
      expect(new Set(picks.map((p) => p.station.id)).size).toBe(5)
      for (const p of picks) expect(p.score).toBeGreaterThanOrEqual(3)
    }
  })

  it('rng=0 なら最高点から順に、同点は駅ID順', () => {
    const picks = drawWeighted(items([5, 5, 9, 1]), fixed(0))
    expect(picks.map((p) => p.station.id)).toEqual(['s02', 's00', 's01', 's03'])
  })

  it('rng が 1 に近くても範囲外にならない', () => {
    const picks = drawWeighted(items([3, 3, 3]), fixed(0.999999999))
    expect(picks).toHaveLength(3)
  })

  it('負のスコア・全同点・0件・1件でも動く', () => {
    expect(drawWeighted(items([-8, -7.5, -8]), fixed(0.5))).toHaveLength(3)
    expect(drawWeighted(items([2, 2, 2, 2, 2, 2]), fixed(0.5))).toHaveLength(5)
    expect(drawWeighted([], fixed(0.5))).toEqual([])
    expect(drawWeighted(items([1]), fixed(0.5))).toHaveLength(1)
  })

  it('高いスコアほど当たりやすい', () => {
    const list = items([10, 0])
    let seed = 1
    const rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
    let high = 0
    for (let i = 0; i < 2000; i++) if (drawWeighted(list, rng, 1)[0].score === 10) high++
    expect(high).toBeGreaterThan(1600) // 重み 11:1
  })
})
