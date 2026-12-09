import type { PlaceState, PlaceStatusRecord } from '@/lib/types'
import { db } from './schema'

/** 変更前のレコード（無かったら undefined）。「元に戻す」に使う。 */
export type PrevStatus = PlaceStatusRecord | undefined

function isEmpty(r: PlaceStatusRecord): boolean {
  return r.state === null && r.memo.trim() === ''
}

async function putOrDelete(next: PlaceStatusRecord): Promise<void> {
  if (isEmpty(next)) await db.placeStatus.delete(next.stationId)
  else await db.placeStatus.put(next)
}

/** 状態を変える（null で解除）。メモは残す。変更前のレコードを返す。 */
export async function setState(stationId: string, state: PlaceState | null, now = Date.now()): Promise<PrevStatus> {
  return db.transaction('rw', db.placeStatus, async () => {
    const prev = await db.placeStatus.get(stationId)
    if (prev && prev.state === state) return prev
    await putOrDelete({ stationId, state, stateChangedAt: now, memo: prev?.memo ?? '' })
    return prev
  })
}

/** メモを変える。状態と「状態にした日時」は変えない。変更前のレコードを返す。 */
export async function setMemo(stationId: string, memo: string, now = Date.now()): Promise<PrevStatus> {
  return db.transaction('rw', db.placeStatus, async () => {
    const prev = await db.placeStatus.get(stationId)
    if ((prev?.memo ?? '') === memo) return prev
    await putOrDelete({
      stationId,
      state: prev?.state ?? null,
      stateChangedAt: prev?.stateChangedAt ?? now,
      memo,
    })
    return prev
  })
}

/** 「元に戻す」: 変更前のレコードに戻す（無かったなら削除）。 */
export async function restore(stationId: string, prev: PrevStatus): Promise<void> {
  await db.transaction('rw', db.placeStatus, async () => {
    if (prev) await db.placeStatus.put(prev)
    else await db.placeStatus.delete(stationId)
  })
}

export async function getAllStatuses(): Promise<PlaceStatusRecord[]> {
  return db.placeStatus.toArray()
}
