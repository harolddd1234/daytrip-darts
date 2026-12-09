import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '@/lib/normalize'
import { db, DB_VERSION } from './schema'
import { getSettings, saveSettings } from './settings'
import { restore, setMemo, setState } from './placeStatus'
import { addLog, LOG_KEEP, recentStationIds } from './suggestionLog'

beforeEach(async () => {
  await db.open()
})
afterEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

describe('schema', () => {
  it('version と各テーブルが開ける', async () => {
    expect(db.verno).toBe(DB_VERSION)
    expect(db.tables.map((t) => t.name).sort()).toEqual(['placeStatus', 'settings', 'suggestionLog'])
  })
})

describe('settings', () => {
  it('未保存なら初期値、保存すれば読み戻せる', async () => {
    expect(await getSettings()).toEqual(DEFAULT_SETTINGS)
    await saveSettings({ ...DEFAULT_SETTINGS, budget: 3000, originId: 'komagome' })
    const s = await getSettings()
    expect(s.budget).toBe(3000)
    expect(s.originId).toBe('komagome')
  })

  it('壊れた保存値は直して読む', async () => {
    await db.settings.put({ id: 'singleton', budget: -1, modes: [] } as never)
    const s = await getSettings()
    expect(s.budget).toBe(500)
    expect(s.modes).toEqual(['train', 'bus'])
  })
})

describe('placeStatus', () => {
  it('状態を設定し、変更前（無し）を返す', async () => {
    const prev = await setState('kamakura', 'stock', 100)
    expect(prev).toBeUndefined()
    expect(await db.placeStatus.get('kamakura')).toEqual({
      stationId: 'kamakura',
      state: 'stock',
      stateChangedAt: 100,
      memo: '',
    })
  })

  it('メモは状態がなくても残せ、状態を変えても残る', async () => {
    await setMemo('kamakura', '大仏を見る', 100)
    expect((await db.placeStatus.get('kamakura'))?.state).toBeNull()
    await setState('kamakura', 'visited', 200)
    await setState('kamakura', null, 300)
    const r = await db.placeStatus.get('kamakura')
    expect(r?.memo).toBe('大仏を見る')
    expect(r?.state).toBeNull()
  })

  it('状態もメモもなくなったらレコードを消す', async () => {
    await setState('kamakura', 'ban', 100)
    await setState('kamakura', null, 200)
    expect(await db.placeStatus.get('kamakura')).toBeUndefined()
  })

  it('メモの編集では「状態にした日時」が変わらない', async () => {
    await setState('kamakura', 'stock', 100)
    await setMemo('kamakura', 'memo', 999)
    expect((await db.placeStatus.get('kamakura'))?.stateChangedAt).toBe(100)
  })

  it('restore で変更前（メモ込み）に戻せる。無しにも戻せる', async () => {
    await setState('kamakura', 'stock', 100)
    await setMemo('kamakura', 'メモ', 110)
    const prev = await setState('kamakura', null, 200)
    expect((await db.placeStatus.get('kamakura'))?.state).toBeNull()
    await restore('kamakura', prev)
    expect(await db.placeStatus.get('kamakura')).toEqual({
      stationId: 'kamakura',
      state: 'stock',
      stateChangedAt: 100,
      memo: 'メモ',
    })

    const prev2 = await setState('zushi', 'ban', 300)
    await restore('zushi', prev2)
    expect(await db.placeStatus.get('zushi')).toBeUndefined()
  })

  it('同じ状態をもう一度設定しても日時は変わらない', async () => {
    await setState('kamakura', 'stock', 100)
    await setState('kamakura', 'stock', 500)
    expect((await db.placeStatus.get('kamakura'))?.stateChangedAt).toBe(100)
  })
})

describe('suggestionLog', () => {
  it(`最新${LOG_KEEP}件だけ残す`, async () => {
    for (let i = 0; i < LOG_KEEP + 3; i++) {
      await addLog({ originId: 'shinjuku', settings: DEFAULT_SETTINGS, stationIds: [`s${i}`] }, i)
    }
    expect(await db.suggestionLog.count()).toBe(LOG_KEEP)
    const oldest = await db.suggestionLog.orderBy('createdAt').first()
    expect(oldest?.stationIds).toEqual(['s3'])
  })

  it('直近5回分の駅IDを返す（出発駅は区別しない）', async () => {
    for (let i = 0; i < 7; i++) {
      await addLog({ originId: i % 2 ? 'komagome' : 'shinjuku', settings: DEFAULT_SETTINGS, stationIds: [`s${i}`] }, i)
    }
    expect([...(await recentStationIds())].sort()).toEqual(['s2', 's3', 's4', 's5', 's6'])
  })
})
