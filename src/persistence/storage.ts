import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import { createDefaultData } from '../data/presets'
import type { AppData } from '../types'

export const STORAGE_KEY = 'hitchcheck.v1'

export interface StorageAdapter {
  load(): Promise<AppData | null>
  save(data: AppData): Promise<void>
}

export function isAppData(value: unknown): value is AppData {
  if (!value || typeof value !== 'object') return false
  const data = value as AppData
  return data.version === 1 && Array.isArray(data.vehicles) && Array.isArray(data.trailers) && Array.isArray(data.loadouts)
}

export function normalizeAppData(raw: unknown): AppData {
  const fallback = createDefaultData()
  if (!isAppData(raw)) return fallback
  return {
    ...fallback,
    ...raw,
    vehicles: raw.vehicles.length ? raw.vehicles : fallback.vehicles,
    trailers: raw.trailers.length ? raw.trailers : fallback.trailers,
    loadouts: raw.loadouts ?? fallback.loadouts,
    photos: {
      baseline: raw.photos?.baseline ?? null,
      loaded: raw.photos?.loaded ?? null,
    },
    squat: {
      baseline: raw.squat?.baseline ?? null,
      loaded: raw.squat?.loaded ?? null,
      calibration: raw.squat?.calibration ?? fallback.squat.calibration,
    },
    settings: { ...fallback.settings, ...raw.settings },
  }
}

export class MemoryStorage implements StorageAdapter {
  private data: AppData | null = null

  async load(): Promise<AppData | null> {
    return this.data ? structuredClone(this.data) : null
  }

  async save(data: AppData): Promise<void> {
    this.data = structuredClone(data)
  }
}

export class LocalStorageAdapter implements StorageAdapter {
  constructor(private readonly key = STORAGE_KEY) {}

  async load(): Promise<AppData | null> {
    if (typeof localStorage === 'undefined') return null
    const raw = localStorage.getItem(this.key)
    if (!raw) return null
    try {
      return normalizeAppData(JSON.parse(raw) as unknown)
    } catch {
      return null
    }
  }

  async save(data: AppData): Promise<void> {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(this.key, JSON.stringify(data))
  }
}

export class PreferencesStorageAdapter implements StorageAdapter {
  constructor(private readonly key = STORAGE_KEY) {}

  async load(): Promise<AppData | null> {
    const { value } = await Preferences.get({ key: this.key })
    if (!value) return null
    try {
      return normalizeAppData(JSON.parse(value) as unknown)
    } catch {
      return null
    }
  }

  async save(data: AppData): Promise<void> {
    await Preferences.set({ key: this.key, value: JSON.stringify(data) })
  }
}

export function createStorageAdapter(): StorageAdapter {
  if (typeof window !== 'undefined' && Capacitor.isNativePlatform()) {
    return new PreferencesStorageAdapter()
  }
  return new LocalStorageAdapter()
}

export async function loadOrSeed(adapter: StorageAdapter): Promise<AppData> {
  const existing = await adapter.load()
  if (existing) return normalizeAppData(existing)
  const seeded = createDefaultData()
  await adapter.save(seeded)
  return seeded
}
