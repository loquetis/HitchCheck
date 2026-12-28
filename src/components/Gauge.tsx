import type { GaugeStatus } from '../types'

interface GaugeProps {
  label: string
  value: string
  sub: string
  status: GaugeStatus
  fillPct: number
}

export function Gauge({ label, value, sub, status, fillPct }: GaugeProps) {
  const width = Math.max(0, Math.min(100, fillPct))
  return (
    <div className="gauge">
      <div className="label">{label}</div>
      <div className={`value status-${status}`}>{value}</div>
      <div className="sub">{sub}</div>
      <div className="meter">
        <span className={`fill-${status}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  )
}
