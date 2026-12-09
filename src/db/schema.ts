import { Dexie, type EntityTable } from 'dexie'
import type { PlaceStatusRecord, Settings, SuggestionLogRecord } from '@/lib/types'

export interface SettingsRow extends Settings {
  id: 'singleton'
}

export const DB_NAME = 'daytrip-darts'
export const DB_VERSION = 1

export class DartsDB extends Dexie {
  settings!: EntityTable<SettingsRow, 'id'>
  placeStatus!: EntityTable<PlaceStatusRecord, 'stationId'>
  suggestionLog!: EntityTable<SuggestionLogRecord, 'id'>

  constructor(name = DB_NAME) {
    super(name)
    // version 1。項目を増やすだけなら version を上げずに normalizeSettings で吸収する。
    // インデックスを変えるときは version を上げ、upgrade を書いてテストを足すこと。
    this.version(DB_VERSION).stores({
      settings: 'id',
      placeStatus: 'stationId, state',
      suggestionLog: '++id, createdAt',
    })
  }
}

export const db = new DartsDB()
