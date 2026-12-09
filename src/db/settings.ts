import { normalizeSettings } from '@/lib/normalize'
import type { Settings } from '@/lib/types'
import { db } from './schema'

export async function getSettings(): Promise<Settings> {
  const row = await db.settings.get('singleton')
  return normalizeSettings(row)
}

/** 設定全体を保存する（部分更新はしない＝書き込みが前後しても混ざらない）。 */
export async function saveSettings(settings: Settings): Promise<void> {
  await db.settings.put({ ...normalizeSettings(settings), id: 'singleton' })
}
