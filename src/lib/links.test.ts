import { describe, expect, it } from 'vitest'
import { mapUrl, transitUrl } from './links'
import { seasonOf } from './season'

describe('links', () => {
  it('乗換案内のURLは駅名をエンコードする', () => {
    expect(transitUrl('新宿', '元町・中華街')).toBe(
      'https://transit.yahoo.co.jp/search/result?from=%E6%96%B0%E5%AE%BF&to=%E5%85%83%E7%94%BA%E3%83%BB%E4%B8%AD%E8%8F%AF%E8%A1%97',
    )
  })
  it('地図のURLは緯度経度で検索する', () => {
    expect(mapUrl(35.319, 139.5507)).toBe('https://www.google.com/maps/search/?api=1&query=35.319%2C139.5507')
  })
})

describe('seasonOf', () => {
  it.each([
    [2, 'winter'],
    [3, 'spring'],
    [5, 'spring'],
    [6, 'summer'],
    [8, 'summer'],
    [9, 'autumn'],
    [11, 'autumn'],
    [12, 'winter'],
    [1, 'winter'],
  ])('%i月は%s', (month, season) => {
    expect(seasonOf(new Date(2026, month - 1, 15))).toBe(season)
  })
})
