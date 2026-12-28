import { useState } from 'react'
import { Gauge } from '../components/Gauge'
import { RigDiagram } from '../components/RigDiagram'
import { CARGO_CATALOG } from '../data/presets'
import { defaultTrailerPosition, defaultVehiclePosition, isVehicleZone } from '../physics/geometry'
import { formatLb, formatPct, gaugeFromMargin } from '../physics/engine'
import { useStore } from '../state/store'
import type { CargoItem, LoadZone } from '../types'

function uid(): string {
  return `cargo-${crypto.randomUUID()}`
}

export function SimulatorPage() {
  const { data, vehicle, trailer, loadout, physics, updateLoadout, setCargo, setData } = useStore()
  const [selectedZone, setSelectedZone] = useState<LoadZone | null>('front-storage')
  const [dragName, setDragName] = useState<string | null>(null)

  const addCargo = (partial: Omit<CargoItem, 'id' | 'positionIn'> & { positionIn?: number }, zone?: LoadZone) => {
    const nextZone = zone ?? partial.zone
    const positionIn =
      partial.positionIn ??
      (isVehicleZone(nextZone) ? defaultVehiclePosition(nextZone, vehicle) : defaultTrailerPosition(nextZone, trailer))
    setCargo([...loadout.cargo, { ...partial, id: uid(), zone: nextZone, positionIn }])
  }

  const tongueStatus = physics.tongueBand === 'safe' ? 'green' : physics.tongueBand === 'low' ? 'red' : 'amber'
  const swayStatus =
    physics.swayRiskLevel === 'low' ? 'green' : physics.swayRiskLevel === 'moderate' ? 'amber' : 'red'

  return (
    <div className="stack">
      <div className="panel no-print">
        <div className="form-grid">
          <label className="field">
            Tow vehicle
            <select
              value={vehicle.id}
              onChange={(e) => {
                const id = e.target.value
                setData((prev) => ({ ...prev, settings: { ...prev.settings, activeVehicleId: id } }))
                updateLoadout({ vehicleId: id })
              }}
            >
              {data.vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Trailer
            <select
              value={trailer.id}
              onChange={(e) => {
                const id = e.target.value
                setData((prev) => ({ ...prev, settings: { ...prev.settings, activeTrailerId: id } }))
                updateLoadout({ trailerId: id })
              }}
            >
              {data.trailers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Saved loadout
            <select
              value={data.settings.activeLoadoutId ?? ''}
              onChange={(e) =>
                setData((prev) => ({ ...prev, settings: { ...prev.settings, activeLoadoutId: e.target.value } }))
              }
            >
              {data.loadouts.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
          <button
            className="btn"
            onClick={() => {
              const name = prompt('Loadout name', loadout.name) ?? loadout.name
              const copy = { ...loadout, id: `loadout-${crypto.randomUUID()}`, name, updatedAt: new Date().toISOString() }
              setData((prev) => ({
                ...prev,
                loadouts: [...prev.loadouts, copy],
                settings: { ...prev.settings, activeLoadoutId: copy.id },
              }))
            }}
          >
            Save trip loadout
          </button>
        </div>
      </div>

      <div className="gauges">
        <Gauge
          label="Tongue weight"
          value={`${formatLb(physics.tongueWeightLb)} · ${formatPct(physics.tongueWeightPct)}`}
          sub="Safe band 10–15% of loaded trailer"
          status={tongueStatus}
          fillPct={(physics.tongueWeightPct / 20) * 100}
        />
        <Gauge
          label="Payload margin"
          value={formatLb(physics.payloadMarginLb)}
          sub={`Used ${formatLb(physics.payloadUsedLb)} of ${formatLb(vehicle.payloadCapacityLb)}`}
          status={gaugeFromMargin(physics.payloadMarginLb, vehicle.payloadCapacityLb * 0.1)}
          fillPct={vehicle.payloadCapacityLb ? (physics.payloadUsedLb / vehicle.payloadCapacityLb) * 100 : 0}
        />
        <Gauge
          label="Rear GAWR margin"
          value={formatLb(physics.rearGawrMarginLb)}
          sub={`Rear axle ${formatLb(physics.rearAxleLoadLb)} / ${formatLb(vehicle.rearGawrLb)}`}
          status={gaugeFromMargin(physics.rearGawrMarginLb, 200)}
          fillPct={vehicle.rearGawrLb ? (physics.rearAxleLoadLb / vehicle.rearGawrLb) * 100 : 0}
        />
        <Gauge
          label="Sway risk"
          value={`${physics.swayRiskScore} · ${physics.swayRiskLevel}`}
          sub={`GCWR margin ${formatLb(physics.gcwrMarginLb)} · trailer GVWR margin ${formatLb(physics.trailerGvwrMarginLb)}`}
          status={swayStatus}
          fillPct={physics.swayRiskScore}
        />
      </div>

      <div className="grid-2">
        <div className="stack">
          <div className="panel">
            <h2>Load balance diagram</h2>
            <RigDiagram
              vehicle={vehicle}
              trailer={trailer}
              cargo={loadout.cargo}
              physics={physics}
              selectedZone={selectedZone}
              onSelectZone={setSelectedZone}
              onDropCargo={(zone) => {
                if (!dragName) {
                  setSelectedZone(zone)
                  return
                }
                const catalog = CARGO_CATALOG.find((c) => c.name === dragName)
                if (catalog) addCargo({ ...catalog, zone }, zone)
                setDragName(null)
              }}
            />
          </div>

          <div className="panel">
            <h2>Tanks, propane, WDH</h2>
            <div className="grid-3">
              {(['freshPct', 'grayPct', 'blackPct'] as const).map((key) => (
                <label className="field" key={key}>
                  {key.replace('Pct', '')} {loadout.tanks[key]}%
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={loadout.tanks[key]}
                    onChange={(e) =>
                      updateLoadout({ tanks: { ...loadout.tanks, [key]: Number(e.target.value) } })
                    }
                  />
                </label>
              ))}
            </div>
            <div className="stack" style={{ marginTop: 10 }}>
              <label className="field">
                Propane fill {loadout.propaneFillPct}%
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={loadout.propaneFillPct}
                  onChange={(e) => updateLoadout({ propaneFillPct: Number(e.target.value) })}
                />
              </label>
              <label className="field">
                WDH transfer {loadout.wdh.transferPct}%
                <input
                  type="range"
                  min={0}
                  max={100}
                  disabled={!vehicle.wdhSupported}
                  value={loadout.wdh.transferPct}
                  onChange={(e) => updateLoadout({ wdh: { ...loadout.wdh, transferPct: Number(e.target.value) } })}
                />
              </label>
              <label className="row">
                <input
                  type="checkbox"
                  checked={loadout.wdh.enabled && vehicle.wdhSupported}
                  disabled={!vehicle.wdhSupported}
                  onChange={(e) => updateLoadout({ wdh: { ...loadout.wdh, enabled: e.target.checked } })}
                />
                Weight-distribution hitch engaged
              </label>
            </div>
            <p className="muted">
              Water is modeled at 8.34 lb/gal. Hitch lever arm uses wheelbase {vehicle.wheelbaseIn} in and overhang{' '}
              {vehicle.hitchOverhangIn} in. WDH restores a share of the front-axle unload.
            </p>
          </div>
        </div>

        <div className="stack">
          <div className="panel">
            <h2>Cargo</h2>
            <div className="row" style={{ marginBottom: 8 }}>
              {CARGO_CATALOG.map((item) => (
                <button
                  key={item.name}
                  className="btn"
                  draggable
                  onDragStart={() => setDragName(item.name)}
                  onClick={() => addCargo(item, selectedZone ?? item.zone)}
                >
                  {item.name} ({item.weightLb} lb)
                </button>
              ))}
            </div>
            <div className="cargo-list">
              {loadout.cargo.map((item) => (
                <div className="cargo-item" key={item.id}>
                  <input
                    value={item.name}
                    onChange={(e) =>
                      setCargo(loadout.cargo.map((c) => (c.id === item.id ? { ...c, name: e.target.value } : c)))
                    }
                  />
                  <input
                    type="number"
                    value={item.weightLb}
                    onChange={(e) =>
                      setCargo(
                        loadout.cargo.map((c) => (c.id === item.id ? { ...c, weightLb: Number(e.target.value) } : c)),
                      )
                    }
                  />
                  <select
                    value={item.zone}
                    onChange={(e) => {
                      const zone = e.target.value as LoadZone
                      const positionIn = isVehicleZone(zone)
                        ? defaultVehiclePosition(zone, vehicle)
                        : defaultTrailerPosition(zone, trailer)
                      setCargo(loadout.cargo.map((c) => (c.id === item.id ? { ...c, zone, positionIn } : c)))
                    }}
                  >
                    <option value="cab">Cab</option>
                    <option value="cargo-bed">Cargo / bed</option>
                    <option value="tongue">Tongue</option>
                    <option value="front-storage">Front storage</option>
                    <option value="over-axle">Over axle</option>
                    <option value="rear-storage">Rear storage</option>
                  </select>
                  <input
                    type="number"
                    title="Position inches"
                    value={Math.round(item.positionIn)}
                    onChange={(e) =>
                      setCargo(
                        loadout.cargo.map((c) => (c.id === item.id ? { ...c, positionIn: Number(e.target.value) } : c)),
                      )
                    }
                  />
                  <button className="btn danger" onClick={() => setCargo(loadout.cargo.filter((c) => c.id !== item.id))}>
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <h2>Coach</h2>
            <div className="stack">
              {physics.recommendations.map((rec) => (
                <div key={rec.id} className={`coach ${rec.severity}`}>
                  <strong>{rec.title}</strong>
                  <div>{rec.detail}</div>
                </div>
              ))}
            </div>
            <p className="muted" style={{ marginTop: 10 }}>
              Combined {formatLb(physics.combinedWeightLb)} · tow capacity margin {formatLb(physics.towCapacityMarginLb)} ·
              max tongue margin {formatLb(physics.maxTongueMarginLb)} · WDH restore {formatLb(physics.wdhRestoreLb)}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
