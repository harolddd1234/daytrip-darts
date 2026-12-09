import type { Origin, OriginId } from '@/lib/types'

export const ORIGINS: Origin[] = [
  { id: 'shinjuku', name: '新宿' },
  { id: 'komagome', name: '駒込' },
]

export function originName(id: OriginId): string {
  return ORIGINS.find((o) => o.id === id)?.name ?? id
}
