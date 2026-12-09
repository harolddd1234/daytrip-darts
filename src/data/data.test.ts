import { describe, expect, it } from 'vitest'
import { ROUTES, STATIONS } from './index'
import { ORIGINS } from './origins'

const TAGS = ['sightseeing', 'food', 'activity']
const SEASONS = ['spring', 'summer', 'autumn', 'winter']
const WALKING = ['low', 'mid', 'high']
const MODES = ['train', 'bus']

describe('同梱データの整合性', () => {
  it('駅は40駅以上あり、IDは英小文字で重複しない', () => {
    expect(STATIONS.length).toBeGreaterThanOrEqual(40)
    const ids = STATIONS.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9]*$/)
  })

  it('各駅の項目が決められた形・範囲にある', () => {
    for (const s of STATIONS) {
      const at = `駅 ${s.id}`
      expect(s.name, at).not.toMatch(/[（）()]/)
      expect(s.name.length, at).toBeGreaterThan(0)
      expect(s.lat, at).toBeGreaterThan(24)
      expect(s.lat, at).toBeLessThan(46)
      expect(s.lng, at).toBeGreaterThan(122)
      expect(s.lng, at).toBeLessThan(154)
      expect(Number.isInteger(s.hiddenGem), at).toBe(true)
      expect(s.hiddenGem, at).toBeGreaterThanOrEqual(0)
      expect(s.hiddenGem, at).toBeLessThanOrEqual(10)
      expect(s.tags.length, at).toBeGreaterThan(0)
      for (const t of s.tags) expect(TAGS, at).toContain(t)
      for (const se of s.seasons) expect(SEASONS, at).toContain(se)
      expect(WALKING, at).toContain(s.walking)
      expect(s.highlights.length, at).toBeGreaterThanOrEqual(2)
      expect(s.highlights.length, at).toBeLessThanOrEqual(3)
      expect(s.description.length, at).toBeGreaterThan(0)
    }
  })

  it('経路は実在する出発駅・駅を指し、1組1本で、値が範囲内', () => {
    const stationIds = new Set(STATIONS.map((s) => s.id))
    const originIds = new Set<string>(ORIGINS.map((o) => o.id))
    const pairs = new Set<string>()
    for (const r of ROUTES) {
      const at = `経路 ${r.originId}→${r.stationId}`
      expect(originIds.has(r.originId), at).toBe(true)
      expect(stationIds.has(r.stationId), at).toBe(true)
      const key = `${r.originId}:${r.stationId}`
      expect(pairs.has(key), at).toBe(false)
      pairs.add(key)
      expect(r.fare, at).toBeGreaterThan(0)
      expect(r.minutes, at).toBeGreaterThanOrEqual(1)
      expect(r.minutes, at).toBeLessThanOrEqual(120)
      expect(r.transfers, at).toBeGreaterThanOrEqual(0)
      expect(r.modes.length, at).toBeGreaterThan(0)
      for (const m of r.modes) expect(MODES, at).toContain(m)
    }
  })

  it('すべての駅に少なくとも1本の経路がある', () => {
    for (const s of STATIONS) {
      expect(ROUTES.some((r) => r.stationId === s.id), s.id).toBe(true)
    }
  })
})
