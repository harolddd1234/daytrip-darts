import type { RelaxCounts } from './dart'
import type { PlaceState, Tag, Walking } from './types'

export function yen(n: number): string {
  return `${n.toLocaleString('ja-JP')}円`
}

export function dateLabel(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`
}

export const STATE_LABEL: Record<PlaceState, string> = {
  stock: 'ストック',
  visited: '行った',
  ban: 'BAN',
}

/** 状態を変えたときのトースト文言 */
export function stateMessage(next: PlaceState | null, prev: PlaceState | null): string {
  if (next === null) return prev ? `${STATE_LABEL[prev]}を解除しました` : '解除しました'
  if (next === 'stock') return 'ストックに追加しました'
  if (next === 'visited') return '「行った」に登録しました'
  return 'BANしました。今後は候補に出ません'
}

export const TAG_LABEL: Record<Tag, string> = {
  sightseeing: '観光',
  food: '飲食',
  activity: '体験',
}

export const WALKING_LABEL: Record<Walking, string> = {
  low: '少なめ',
  mid: 'ふつう',
  high: '多め',
}

export function crowdLabel(level: number): string {
  if (level === 0) return '定番の人気駅を優先'
  if (level <= 2) return '人気寄り'
  if (level <= 4) return 'やや人気寄り'
  if (level === 5) return 'バランス'
  if (level <= 7) return 'やや穴場寄り'
  if (level <= 9) return '穴場寄り'
  return '空いている穴場を最優先'
}

export function relaxHint(relax: RelaxCounts): string[] {
  const hints: string[] = []
  if (relax.budget > 0) hints.push(`予算をゆるめると${relax.budget}駅`)
  if (relax.time > 0) hints.push(`移動時間をゆるめると${relax.time}駅`)
  if (relax.modes > 0) hints.push(`交通手段を増やすと${relax.modes}駅`)
  if (relax.visited > 0) hints.push(`行った駅も含めると${relax.visited}駅`)
  return hints
}
