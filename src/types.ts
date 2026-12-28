export type ThemeMode = 'dark' | 'light'

export type VehicleKind = 'suv' | 'pickup' | 'van' | 'other'
export type TrailerKind = 'travel' | 'utility' | 'boat' | 'other'

export type VehicleZone = 'cab' | 'cargo-bed'
export type TrailerZone = 'tongue' | 'front-storage' | 'over-axle' | 'rear-storage'
export type LoadZone = VehicleZone | TrailerZone

export type GaugeStatus = 'green' | 'amber' | 'red'
export type SwayLevel = 'low' | 'moderate' | 'high' | 'severe'
export type TongueBand = 'low' | 'safe' | 'high'

export interface TowVehicle {
  id: string
  name: string
  kind: VehicleKind
  gvwrLb: number
  curbWeightLb: number
  payloadCapacityLb: number
  maxTowingLb: number
  maxTongueLb: number
  rearGawrLb: number
  frontGawrLb: number
  gcwrLb: number
  wheelbaseIn: number
  hitchOverhangIn: number
  frontEmptySplit: number
  rearEmptySplit: number
  wdhSupported: boolean
  notes: string
}

export interface Trailer {
  id: string
  name: string
  kind: TrailerKind
  dryWeightLb: number
  gvwrLb: number
  emptyTongueLb: number
  lengthFt: number
  couplerToAxleIn: number
  freshGal: number
  grayGal: number
  blackGal: number
  freshPosIn: number
  grayPosIn: number
  blackPosIn: number
  propaneLb: number
  propanePosIn: number
  batteryLb: number
  batteryPosIn: number
  notes: string
}

export interface CargoItem {
  id: string
  name: string
  weightLb: number
  zone: LoadZone
  /** Inches aft of the coupler for trailer cargo, or inches aft of the front axle for vehicle cargo. */
  positionIn: number
}

export interface TankFill {
  freshPct: number
  grayPct: number
  blackPct: number
}

export interface WdhSettings {
  enabled: boolean
  transferPct: number
}

export interface Loadout {
  id: string
  name: string
  vehicleId: string
  trailerId: string
  cargo: CargoItem[]
  tanks: TankFill
  wdh: WdhSettings
  propaneFillPct: number
  notes: string
  updatedAt: string
}

export interface PhotoRecord {
  id: string
  name: string
  dataUrl: string
  capturedAt: string
}

export interface Point {
  x: number
  y: number
}

export interface SquatMarkers {
  frontArch: Point
  rearArch: Point
  frontWheel: Point
  rearWheel: Point
  groundY: number
}

export interface SquatCalibration {
  tireDiameterIn: number
  tireDiameterPx: number
  archHeightIn: number
}

export interface AppSettings {
  theme: ThemeMode
  activeVehicleId: string
  activeTrailerId: string
  activeLoadoutId: string | null
}

export interface AppData {
  version: 1
  vehicles: TowVehicle[]
  trailers: Trailer[]
  loadouts: Loadout[]
  photos: {
    baseline: PhotoRecord | null
    loaded: PhotoRecord | null
  }
  squat: {
    baseline: SquatMarkers | null
    loaded: SquatMarkers | null
    calibration: SquatCalibration
  }
  settings: AppSettings
}

export interface PhysicsInput {
  vehicle: TowVehicle
  trailer: Trailer
  cargo: CargoItem[]
  tanks: TankFill
  wdh: WdhSettings
  propaneFillPct: number
}

export interface Recommendation {
  id: string
  severity: GaugeStatus
  title: string
  detail: string
}

export interface PhysicsResult {
  loadedTrailerWeightLb: number
  trailerGvwrMarginLb: number
  waterWeightLb: number
  cargoTrailerLb: number
  cargoVehicleLb: number
  tongueWeightLb: number
  tongueWeightPct: number
  tongueBand: TongueBand
  hitchRearDeltaLb: number
  hitchFrontDeltaLb: number
  wdhRestoreLb: number
  frontAxleLoadLb: number
  rearAxleLoadLb: number
  rearGawrMarginLb: number
  frontGawrMarginLb: number
  loadedVehicleWeightLb: number
  payloadUsedLb: number
  payloadMarginLb: number
  combinedWeightLb: number
  gcwrMarginLb: number
  towCapacityMarginLb: number
  maxTongueMarginLb: number
  swayRiskScore: number
  swayRiskLevel: SwayLevel
  zoneWeights: Record<LoadZone, number>
  recommendations: Recommendation[]
}

export interface SquatResult {
  inchesPerPixel: number
  baselineRearGapIn: number
  loadedRearGapIn: number
  baselineFrontGapIn: number
  loadedFrontGapIn: number
  rearSquatIn: number
  frontLiftIn: number
  rearSquatPct: number
  frontLiftPct: number
  rearStatus: GaugeStatus
  frontStatus: GaugeStatus
  overallStatus: GaugeStatus
  notes: string[]
}

export const WATER_LB_PER_GAL = 8.34
export const TONGUE_SAFE_MIN_PCT = 10
export const TONGUE_SAFE_MAX_PCT = 15
export const TONGUE_TARGET_PCT = 12
