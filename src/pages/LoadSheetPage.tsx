import { formatLb, formatPct } from '../physics/engine'
import { useStore } from '../state/store'

export function LoadSheetPage() {
  const { vehicle, trailer, loadout, physics } = useStore()
  const printed = new Date().toLocaleString()

  return (
    <div className="stack">
      <div className="row no-print">
        <button className="btn primary" onClick={() => window.print()}>
          Print / save PDF
        </button>
      </div>
      <article className="panel load-sheet">
        <h1>HitchCheck Pre-Trip Load Sheet</h1>
        <p>
          {printed} · {loadout.name}
        </p>
        <h2>Rig</h2>
        <table>
          <tbody>
            <tr>
              <th>Tow vehicle</th>
              <td>{vehicle.name}</td>
            </tr>
            <tr>
              <th>Trailer</th>
              <td>{trailer.name}</td>
            </tr>
            <tr>
              <th>WDH</th>
              <td>{loadout.wdh.enabled ? `Engaged, ${loadout.wdh.transferPct}% transfer` : 'Off'}</td>
            </tr>
          </tbody>
        </table>
        <h2>Weights</h2>
        <table>
          <tbody>
            <tr>
              <th>Loaded trailer</th>
              <td>
                {formatLb(physics.loadedTrailerWeightLb)} / GVWR {formatLb(trailer.gvwrLb)} (margin{' '}
                {formatLb(physics.trailerGvwrMarginLb)})
              </td>
            </tr>
            <tr>
              <th>Tongue weight</th>
              <td>
                {formatLb(physics.tongueWeightLb)} · {formatPct(physics.tongueWeightPct)} (target 10–15%)
              </td>
            </tr>
            <tr>
              <th>Payload margin</th>
              <td>{formatLb(physics.payloadMarginLb)}</td>
            </tr>
            <tr>
              <th>Rear axle / GAWR</th>
              <td>
                {formatLb(physics.rearAxleLoadLb)} / {formatLb(vehicle.rearGawrLb)} (margin {formatLb(physics.rearGawrMarginLb)})
              </td>
            </tr>
            <tr>
              <th>GCWR margin</th>
              <td>{formatLb(physics.gcwrMarginLb)}</td>
            </tr>
            <tr>
              <th>Sway risk</th>
              <td>
                {physics.swayRiskScore} · {physics.swayRiskLevel}
              </td>
            </tr>
            <tr>
              <th>Tank water</th>
              <td>
                {formatLb(physics.waterWeightLb)} · fresh {loadout.tanks.freshPct}% / gray {loadout.tanks.grayPct}% / black{' '}
                {loadout.tanks.blackPct}%
              </td>
            </tr>
          </tbody>
        </table>
        <h2>Cargo</h2>
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Zone</th>
              <th>Weight</th>
            </tr>
          </thead>
          <tbody>
            {loadout.cargo.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{item.zone}</td>
                <td>{formatLb(item.weightLb)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h2>Coach notes</h2>
        <ul>
          {physics.recommendations.map((rec) => (
            <li key={rec.id}>
              <strong>{rec.title}.</strong> {rec.detail}
            </li>
          ))}
        </ul>
        <p>Scale-verify tongue, axle, and hitch ratings before highway speeds. This sheet is a coaching aid, not a substitute for certified scales or manufacturer limits.</p>
      </article>
    </div>
  )
}
