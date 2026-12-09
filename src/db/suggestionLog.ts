import { DATA_VERSION } from '@/data'
import type { OriginId, Settings } from '@/lib/types'
import { db } from './schema'

export const LOG_KEEP = 50
export const RECENT_LOGS = 5

export async function addLog(
  entry: { originId: OriginId; settings: Settings; stationIds: string[] },
  now = Date.now(),
): Promise<void> {
  await db.transaction('rw', db.suggestionLog, async () => {
    await db.suggestionLog.add({ ...entry, createdAt: now, dataVersion: DATA_VERSION })
    const count = await db.suggestionLog.count()
    if (count > LOG_KEEP) {
      const old = await db.suggestionLog.orderBy('createdAt').limit(count - LOG_KEEP).primaryKeys()
      await db.suggestionLog.bulkDelete(old)
    }
  })
}

/** 直近 n 回の提示に出た駅ID（出発駅は区別しない）。 */
export async function recentStationIds(n = RECENT_LOGS): Promise<Set<string>> {
  const logs = await db.suggestionLog.orderBy('createdAt').reverse().limit(n).toArray()
  return new Set(logs.flatMap((l) => l.stationIds))
}
