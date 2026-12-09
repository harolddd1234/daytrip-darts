import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, normalizeSettings } from './normalize'

describe('normalizeSettings', () => {
  it('空・null・配列でない値は初期値になる', () => {
    expect(normalizeSettings(undefined)).toEqual(DEFAULT_SETTINGS)
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS)
    expect(normalizeSettings('x')).toEqual(DEFAULT_SETTINGS)
    expect(normalizeSettings({ modes: 'train', focusTags: 3 })).toEqual(DEFAULT_SETTINGS)
  })

  it('正しい値はそのまま残す', () => {
    const s = {
      originId: 'komagome',
      modes: ['train'],
      budget: 3500,
      maxMinutes: 60,
      crowdAvoid: 8,
      focusTags: ['food'],
      walking: 'high',
      considerSeason: false,
      excludeVisited: false,
    }
    expect(normalizeSettings(s)).toEqual(s)
  })

  it('範囲外・刻みずれの数値は丸める', () => {
    const s = normalizeSettings({ budget: 99999, maxMinutes: 5, crowdAvoid: 7.4 })
    expect(s.budget).toBe(5000)
    expect(s.maxMinutes).toBe(30)
    expect(s.crowdAvoid).toBe(7)
    expect(normalizeSettings({ budget: 2049 }).budget).toBe(2000)
    expect(normalizeSettings({ budget: NaN }).budget).toBe(DEFAULT_SETTINGS.budget)
  })

  it('不明な出発駅・タグ・歩く量は初期値／取り除く', () => {
    const s = normalizeSettings({ originId: 'tokyo', focusTags: ['food', 'xx', 'food'], walking: 'run' })
    expect(s.originId).toBe('shinjuku')
    expect(s.focusTags).toEqual(['food'])
    expect(s.walking).toBe('mid')
  })

  it('交通手段が空なら初期値（両方）に戻す', () => {
    expect(normalizeSettings({ modes: [] }).modes).toEqual(['train', 'bus'])
    expect(normalizeSettings({ modes: ['bus', 'plane'] }).modes).toEqual(['bus'])
  })
})
