/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it } from 'vitest'
import { createDefaultData } from '../src/data/presets'
import {
  LocalStorageAdapter,
  MemoryStorage,
  STORAGE_KEY,
  loadOrSeed,
  normalizeAppData,
} from '../src/persistence/storage'

describe('profile persistence', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('seeds starter presets when storage is empty', async () => {
    const adapter = new MemoryStorage()
    const data = await loadOrSeed(adapter)
    expect(data.vehicles.length).toBeGreaterThanOrEqual(2)
    expect(data.trailers.some((t) => t.name.includes('19 ft'))).toBe(true)
    expect(data.trailers.some((t) => t.name.includes('26 ft'))).toBe(true)
    const again = await adapter.load()
    expect(again?.vehicles[0].id).toBe(data.vehicles[0].id)
  })

  it('round-trips vehicles, trailers, loadouts, and photos through localStorage', async () => {
    const adapter = new LocalStorageAdapter()
    const data = createDefaultData()
    data.vehicles[0].payloadCapacityLb = 1555
    data.photos.baseline = {
      id: 'p1',
      name: 'baseline.jpg',
      dataUrl: 'data:image/jpeg;base64,abc',
      capturedAt: '2026-12-28T00:00:00.000Z',
    }
    await adapter.save(data)
    const loaded = await adapter.load()
    expect(loaded?.vehicles[0].payloadCapacityLb).toBe(1555)
    expect(loaded?.photos.baseline?.name).toBe('baseline.jpg')
    expect(localStorage.getItem(STORAGE_KEY)).toContain('"payloadCapacityLb":1555')
  })

  it('falls back to defaults for corrupt payloads', () => {
    const normalized = normalizeAppData({ nope: true })
    expect(normalized.version).toBe(1)
    expect(normalized.vehicles.length).toBeGreaterThan(0)
  })
})
