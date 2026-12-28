import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { createDefaultData } from '../data/presets'
import { computePhysics } from '../physics/engine'
import { createStorageAdapter, loadOrSeed } from '../persistence/storage'
import type {
  AppData,
  CargoItem,
  Loadout,
  PhysicsResult,
  TowVehicle,
  Trailer,
} from '../types'

interface StoreValue {
  data: AppData
  ready: boolean
  vehicle: TowVehicle
  trailer: Trailer
  loadout: Loadout
  physics: PhysicsResult
  setData: (updater: (prev: AppData) => AppData) => void
  updateLoadout: (patch: Partial<Loadout>) => void
  setCargo: (cargo: CargoItem[]) => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setDataState] = useState<AppData>(createDefaultData)
  const [ready, setReady] = useState(false)
  const adapter = useMemo(() => createStorageAdapter(), [])

  useEffect(() => {
    let cancelled = false
    void loadOrSeed(adapter).then((loaded) => {
      if (!cancelled) {
        setDataState(loaded)
        setReady(true)
      }
    })
    return () => {
      cancelled = true
    }
  }, [adapter])

  useEffect(() => {
    if (!ready) return
    document.documentElement.dataset.theme = data.settings.theme
    const handle = window.setTimeout(() => {
      void adapter.save(data)
    }, 200)
    return () => window.clearTimeout(handle)
  }, [adapter, data, ready])

  const vehicle =
    data.vehicles.find((v) => v.id === data.settings.activeVehicleId) ?? data.vehicles[0]
  const trailer =
    data.trailers.find((t) => t.id === data.settings.activeTrailerId) ?? data.trailers[0]

  const loadout: Loadout = useMemo(() => {
    const existing = data.loadouts.find((l) => l.id === data.settings.activeLoadoutId)
    if (existing) return existing
    return {
      id: 'working',
      name: 'Working loadout',
      vehicleId: vehicle.id,
      trailerId: trailer.id,
      cargo: [],
      tanks: { freshPct: 0, grayPct: 0, blackPct: 0 },
      wdh: { enabled: vehicle.wdhSupported, transferPct: 70 },
      propaneFillPct: 100,
      notes: '',
      updatedAt: new Date().toISOString(),
    }
  }, [data.loadouts, data.settings.activeLoadoutId, trailer.id, vehicle.id, vehicle.wdhSupported])

  const physics = useMemo(
    () =>
      computePhysics({
        vehicle,
        trailer,
        cargo: loadout.cargo,
        tanks: loadout.tanks,
        wdh: loadout.wdh,
        propaneFillPct: loadout.propaneFillPct,
      }),
    [vehicle, trailer, loadout],
  )

  const setData = (updater: (prev: AppData) => AppData) => {
    setDataState((prev) => updater(prev))
  }

  const updateLoadout = (patch: Partial<Loadout>) => {
    setDataState((prev) => {
      const id = prev.settings.activeLoadoutId
      const exists = prev.loadouts.some((l) => l.id === id)
      const nextLoadout: Loadout = {
        ...loadout,
        ...patch,
        vehicleId: patch.vehicleId ?? prev.settings.activeVehicleId,
        trailerId: patch.trailerId ?? prev.settings.activeTrailerId,
        updatedAt: new Date().toISOString(),
      }
      return {
        ...prev,
        loadouts: exists
          ? prev.loadouts.map((l) => (l.id === id ? { ...l, ...nextLoadout, id: l.id } : l))
          : [...prev.loadouts, nextLoadout],
        settings: {
          ...prev.settings,
          activeLoadoutId: exists ? id : nextLoadout.id,
          activeVehicleId: nextLoadout.vehicleId,
          activeTrailerId: nextLoadout.trailerId,
        },
      }
    })
  }

  const setCargo = (cargo: CargoItem[]) => updateLoadout({ cargo })

  const value: StoreValue = {
    data,
    ready,
    vehicle,
    trailer,
    loadout,
    physics,
    setData,
    updateLoadout,
    setCargo,
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('StoreProvider missing')
  return ctx
}
