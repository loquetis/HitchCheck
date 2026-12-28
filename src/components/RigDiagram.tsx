import type { CargoItem, LoadZone, PhysicsResult, TowVehicle, Trailer } from '../types'

const ZONES: Array<{ id: LoadZone; label: string }> = [
  { id: 'cab', label: 'Cab' },
  { id: 'cargo-bed', label: 'Cargo / bed' },
  { id: 'tongue', label: 'Tongue / A-frame' },
  { id: 'front-storage', label: 'Front storage' },
  { id: 'over-axle', label: 'Over axle' },
  { id: 'rear-storage', label: 'Rear storage' },
]

interface RigDiagramProps {
  vehicle: TowVehicle
  trailer: Trailer
  cargo: CargoItem[]
  physics: PhysicsResult
  selectedZone: LoadZone | null
  onSelectZone: (zone: LoadZone) => void
  onDropCargo: (zone: LoadZone) => void
}

function zoneFill(weight: number): string {
  if (weight <= 0) return 'rgba(62, 198, 192, 0.12)'
  if (weight < 80) return 'rgba(62, 198, 192, 0.28)'
  if (weight < 180) return 'rgba(240, 180, 41, 0.35)'
  return 'rgba(239, 91, 91, 0.38)'
}

export function RigDiagram({
  vehicle,
  trailer,
  cargo,
  physics,
  selectedZone,
  onSelectZone,
  onDropCargo,
}: RigDiagramProps) {
  const pickup = vehicle.kind === 'pickup'
  return (
    <div className="diagram-wrap">
      <div className="diagram-caption">
        <strong>{vehicle.name}</strong>
        <span> + </span>
        <strong>{trailer.name}</strong>
        <div>
          Tongue {physics.tongueWeightPct.toFixed(1)}% · Trailer {Math.round(physics.loadedTrailerWeightLb)} lb ·{' '}
          {cargo.length} cargo items
        </div>
      </div>
      <div className="diagram-scroll">
      <svg viewBox="0 0 980 240" width="760" height="186" role="img" aria-label="Tow vehicle and trailer side profile">
        <rect x="0" y="0" width="980" height="280" fill="transparent" />
        <line x1="20" y1="230" x2="960" y2="230" stroke="currentColor" strokeOpacity="0.25" />

        {/* Tow vehicle body */}
        {pickup ? (
          <path
            d="M40 168 L70 118 L210 108 L250 128 L430 128 L430 188 L40 188 Z"
            fill="rgba(90,120,150,0.35)"
            stroke="currentColor"
            strokeOpacity="0.7"
          />
        ) : (
          <path
            d="M48 170 L78 112 L300 104 L360 128 L430 136 L430 188 L48 188 Z"
            fill="rgba(90,120,150,0.35)"
            stroke="currentColor"
            strokeOpacity="0.7"
          />
        )}

        <ZoneRect
          x={78}
          y={118}
          w={130}
          h={62}
          zone="cab"
          selected={selectedZone === 'cab'}
          fill={zoneFill(physics.zoneWeights.cab)}
          onSelect={onSelectZone}
          onDropCargo={onDropCargo}
        />
        <ZoneRect
          x={pickup ? 250 : 300}
          y={128}
          w={pickup ? 170 : 120}
          h={52}
          zone="cargo-bed"
          selected={selectedZone === 'cargo-bed'}
          fill={zoneFill(physics.zoneWeights['cargo-bed'])}
          onSelect={onSelectZone}
          onDropCargo={onDropCargo}
        />

        <circle cx="118" cy="198" r="28" fill="#1a1a1a" stroke="#d7e2ea" strokeWidth="4" />
        <circle cx="352" cy="198" r="28" fill="#1a1a1a" stroke="#d7e2ea" strokeWidth="4" />
        <text x="118" y="203" textAnchor="middle" fontSize="10" fill="#d7e2ea">
          F
        </text>
        <text x="352" y="203" textAnchor="middle" fontSize="10" fill="#d7e2ea">
          R
        </text>

        {/* Hitch */}
        <rect x="430" y="168" width="54" height="10" fill="#c9a227" />
        <circle cx="484" cy="173" r="7" fill="#c9a227" />
        <text x="456" y="160" textAnchor="middle" fontSize="16" fill="currentColor">
          {Math.round(physics.tongueWeightLb)} lb
        </text>

        {/* Trailer */}
        <path
          d="M492 150 L530 118 L860 118 L900 150 L900 188 L492 188 Z"
          fill="rgba(90,120,150,0.28)"
          stroke="currentColor"
          strokeOpacity="0.7"
        />
        <ZoneRect
          x={500}
          y={150}
          w={70}
          h={34}
          zone="tongue"
          selected={selectedZone === 'tongue'}
          fill={zoneFill(physics.zoneWeights.tongue)}
          onSelect={onSelectZone}
          onDropCargo={onDropCargo}
        />
        <ZoneRect
          x={574}
          y={124}
          w={110}
          h={58}
          zone="front-storage"
          selected={selectedZone === 'front-storage'}
          fill={zoneFill(physics.zoneWeights['front-storage'])}
          onSelect={onSelectZone}
          onDropCargo={onDropCargo}
        />
        <ZoneRect
          x={688}
          y={124}
          w={90}
          h={58}
          zone="over-axle"
          selected={selectedZone === 'over-axle'}
          fill={zoneFill(physics.zoneWeights['over-axle'])}
          onSelect={onSelectZone}
          onDropCargo={onDropCargo}
        />
        <ZoneRect
          x={782}
          y={124}
          w={108}
          h={58}
          zone="rear-storage"
          selected={selectedZone === 'rear-storage'}
          fill={zoneFill(physics.zoneWeights['rear-storage'])}
          onSelect={onSelectZone}
          onDropCargo={onDropCargo}
        />

        <circle cx="730" cy="198" r="26" fill="#1a1a1a" stroke="#d7e2ea" strokeWidth="4" />
        {trailer.kind === 'travel' && trailer.lengthFt >= 24 ? (
          <circle cx="778" cy="198" r="26" fill="#1a1a1a" stroke="#d7e2ea" strokeWidth="4" />
        ) : null}

      </svg>
      </div>
      <div className="row" style={{ padding: '8px 10px 10px' }}>
        {ZONES.map((z) => (
          <button
            key={z.id}
            className={`btn ${selectedZone === z.id ? 'primary' : ''}`}
            onClick={() => onSelectZone(z.id)}
          >
            {z.label}: {Math.round(physics.zoneWeights[z.id])} lb
          </button>
        ))}
      </div>
    </div>
  )
}

function ZoneRect(props: {
  x: number
  y: number
  w: number
  h: number
  zone: LoadZone
  selected: boolean
  fill: string
  onSelect: (zone: LoadZone) => void
  onDropCargo: (zone: LoadZone) => void
}) {
  return (
    <g
      className={`zone ${props.selected ? 'hot' : ''}`}
      onClick={() => props.onSelect(props.zone)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        props.onDropCargo(props.zone)
      }}
    >
      <rect
        x={props.x}
        y={props.y}
        width={props.w}
        height={props.h}
        rx="6"
        fill={props.fill}
        stroke={props.selected ? '#3ec6c0' : 'rgba(255,255,255,0.25)'}
        strokeWidth={props.selected ? 2.5 : 1}
      />
    </g>
  )
}
