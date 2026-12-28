import { blankTrailer, blankVehicle } from '../data/presets'
import { useStore } from '../state/store'
import type { TowVehicle, Trailer } from '../types'

function Num({
  label,
  value,
  onChange,
  step = 1,
}: {
  label: string
  value: number
  onChange: (n: number) => void
  step?: number
}) {
  return (
    <label className="field">
      {label}
      <input type="number" step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

export function ProfilesPage() {
  const { data, vehicle, trailer, setData, updateLoadout } = useStore()

  const saveVehicle = (next: TowVehicle) => {
    setData((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) => (v.id === next.id ? next : v)),
    }))
  }
  const saveTrailer = (next: Trailer) => {
    setData((prev) => ({
      ...prev,
      trailers: prev.trailers.map((t) => (t.id === next.id ? next : t)),
    }))
  }

  return (
    <div className="stack">
      <div className="panel">
        <h2>Tow vehicles</h2>
        <div className="profile-list">
          {data.vehicles.map((v) => (
            <button
              key={v.id}
              className={v.id === vehicle.id ? 'active' : ''}
              onClick={() => {
                setData((prev) => ({ ...prev, settings: { ...prev.settings, activeVehicleId: v.id } }))
                updateLoadout({ vehicleId: v.id })
              }}
            >
              {v.name}
              <div className="muted">
                GVWR {v.gvwrLb} · payload {v.payloadCapacityLb} · tow {v.maxTowingLb}
              </div>
            </button>
          ))}
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <button
            className="btn primary"
            onClick={() => {
              const created = blankVehicle()
              setData((prev) => ({
                ...prev,
                vehicles: [...prev.vehicles, created],
                settings: { ...prev.settings, activeVehicleId: created.id },
              }))
            }}
          >
            New vehicle
          </button>
          <button
            className="btn"
            onClick={() => {
              const copy = { ...vehicle, id: `veh-${crypto.randomUUID()}`, name: `${vehicle.name} copy` }
              setData((prev) => ({
                ...prev,
                vehicles: [...prev.vehicles, copy],
                settings: { ...prev.settings, activeVehicleId: copy.id },
              }))
              updateLoadout({ vehicleId: copy.id })
            }}
          >
            Duplicate
          </button>
        </div>
      </div>

      <div className="panel">
        <h2>Vehicle door-sticker specs</h2>
        <label className="field">
          Name
          <input value={vehicle.name} onChange={(e) => saveVehicle({ ...vehicle, name: e.target.value })} />
        </label>
        <div className="form-grid">
          <Num label="GVWR lb" value={vehicle.gvwrLb} onChange={(gvwrLb) => saveVehicle({ ...vehicle, gvwrLb })} />
          <Num label="Curb weight lb" value={vehicle.curbWeightLb} onChange={(curbWeightLb) => saveVehicle({ ...vehicle, curbWeightLb })} />
          <Num label="Payload lb" value={vehicle.payloadCapacityLb} onChange={(payloadCapacityLb) => saveVehicle({ ...vehicle, payloadCapacityLb })} />
          <Num label="Max towing lb" value={vehicle.maxTowingLb} onChange={(maxTowingLb) => saveVehicle({ ...vehicle, maxTowingLb })} />
          <Num label="Max tongue lb" value={vehicle.maxTongueLb} onChange={(maxTongueLb) => saveVehicle({ ...vehicle, maxTongueLb })} />
          <Num label="Rear GAWR lb" value={vehicle.rearGawrLb} onChange={(rearGawrLb) => saveVehicle({ ...vehicle, rearGawrLb })} />
          <Num label="Front GAWR lb" value={vehicle.frontGawrLb} onChange={(frontGawrLb) => saveVehicle({ ...vehicle, frontGawrLb })} />
          <Num label="GCWR lb" value={vehicle.gcwrLb} onChange={(gcwrLb) => saveVehicle({ ...vehicle, gcwrLb })} />
          <Num label="Wheelbase in" value={vehicle.wheelbaseIn} step={0.1} onChange={(wheelbaseIn) => saveVehicle({ ...vehicle, wheelbaseIn })} />
          <Num label="Hitch overhang in" value={vehicle.hitchOverhangIn} step={0.1} onChange={(hitchOverhangIn) => saveVehicle({ ...vehicle, hitchOverhangIn })} />
          <Num label="Front empty split" value={vehicle.frontEmptySplit} step={0.01} onChange={(frontEmptySplit) => saveVehicle({ ...vehicle, frontEmptySplit, rearEmptySplit: 1 - frontEmptySplit })} />
        </div>
        <label className="row" style={{ marginTop: 10 }}>
          <input
            type="checkbox"
            checked={vehicle.wdhSupported}
            onChange={(e) => saveVehicle({ ...vehicle, wdhSupported: e.target.checked })}
          />
          Weight-distribution hitch supported
        </label>
      </div>

      <div className="panel">
        <h2>Trailers</h2>
        <div className="profile-list">
          {data.trailers.map((t) => (
            <button
              key={t.id}
              className={t.id === trailer.id ? 'active' : ''}
              onClick={() => {
                setData((prev) => ({ ...prev, settings: { ...prev.settings, activeTrailerId: t.id } }))
                updateLoadout({ trailerId: t.id })
              }}
            >
              {t.name}
              <div className="muted">
                Dry {t.dryWeightLb} · GVWR {t.gvwrLb} · empty tongue {t.emptyTongueLb}
              </div>
            </button>
          ))}
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <button
            className="btn primary"
            onClick={() => {
              const created = blankTrailer()
              setData((prev) => ({
                ...prev,
                trailers: [...prev.trailers, created],
                settings: { ...prev.settings, activeTrailerId: created.id },
              }))
            }}
          >
            New trailer
          </button>
          <button
            className="btn"
            onClick={() => {
              const copy = { ...trailer, id: `trl-${crypto.randomUUID()}`, name: `${trailer.name} copy` }
              setData((prev) => ({
                ...prev,
                trailers: [...prev.trailers, copy],
                settings: { ...prev.settings, activeTrailerId: copy.id },
              }))
              updateLoadout({ trailerId: copy.id })
            }}
          >
            Duplicate
          </button>
        </div>
      </div>

      <div className="panel">
        <h2>Trailer specs</h2>
        <label className="field">
          Name
          <input value={trailer.name} onChange={(e) => saveTrailer({ ...trailer, name: e.target.value })} />
        </label>
        <div className="form-grid">
          <Num label="Dry weight lb" value={trailer.dryWeightLb} onChange={(dryWeightLb) => saveTrailer({ ...trailer, dryWeightLb })} />
          <Num label="GVWR lb" value={trailer.gvwrLb} onChange={(gvwrLb) => saveTrailer({ ...trailer, gvwrLb })} />
          <Num label="Empty tongue lb" value={trailer.emptyTongueLb} onChange={(emptyTongueLb) => saveTrailer({ ...trailer, emptyTongueLb })} />
          <Num label="Length ft" value={trailer.lengthFt} step={0.1} onChange={(lengthFt) => saveTrailer({ ...trailer, lengthFt })} />
          <Num label="Coupler to axle in" value={trailer.couplerToAxleIn} onChange={(couplerToAxleIn) => saveTrailer({ ...trailer, couplerToAxleIn })} />
          <Num label="Fresh gal" value={trailer.freshGal} onChange={(freshGal) => saveTrailer({ ...trailer, freshGal })} />
          <Num label="Gray gal" value={trailer.grayGal} onChange={(grayGal) => saveTrailer({ ...trailer, grayGal })} />
          <Num label="Black gal" value={trailer.blackGal} onChange={(blackGal) => saveTrailer({ ...trailer, blackGal })} />
          <Num label="Fresh pos in" value={trailer.freshPosIn} onChange={(freshPosIn) => saveTrailer({ ...trailer, freshPosIn })} />
          <Num label="Gray pos in" value={trailer.grayPosIn} onChange={(grayPosIn) => saveTrailer({ ...trailer, grayPosIn })} />
          <Num label="Black pos in" value={trailer.blackPosIn} onChange={(blackPosIn) => saveTrailer({ ...trailer, blackPosIn })} />
          <Num label="Propane lb" value={trailer.propaneLb} onChange={(propaneLb) => saveTrailer({ ...trailer, propaneLb })} />
          <Num label="Propane pos in" value={trailer.propanePosIn} onChange={(propanePosIn) => saveTrailer({ ...trailer, propanePosIn })} />
          <Num label="Battery lb" value={trailer.batteryLb} onChange={(batteryLb) => saveTrailer({ ...trailer, batteryLb })} />
          <Num label="Battery pos in" value={trailer.batteryPosIn} onChange={(batteryPosIn) => saveTrailer({ ...trailer, batteryPosIn })} />
        </div>
      </div>
    </div>
  )
}
