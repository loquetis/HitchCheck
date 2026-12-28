import type { LoadZone, Trailer, TowVehicle } from '../types'

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10
}

export function round0(value: number): number {
  return Math.round(value)
}

export function trailerLengthIn(trailer: Trailer): number {
  return trailer.lengthFt * 12
}

export function defaultTrailerPosition(zone: LoadZone, trailer: Trailer): number {
  const lengthIn = trailerLengthIn(trailer)
  const axle = trailer.couplerToAxleIn
  switch (zone) {
    case 'tongue':
      return 18
    case 'front-storage':
      return Math.max(36, axle * 0.38)
    case 'over-axle':
      return axle
    case 'rear-storage':
      return Math.min(lengthIn - 12, axle + Math.max(36, (lengthIn - axle) * 0.55))
    case 'cab':
      return 18
    case 'cargo-bed':
      return 0
    default:
      return axle
  }
}

export function defaultVehiclePosition(zone: LoadZone, vehicle: TowVehicle): number {
  if (zone === 'cab') return vehicle.wheelbaseIn * 0.28
  if (zone === 'cargo-bed') return vehicle.wheelbaseIn + vehicle.hitchOverhangIn * 0.15
  return vehicle.wheelbaseIn * 0.5
}

export function isTrailerZone(zone: LoadZone): boolean {
  return zone === 'tongue' || zone === 'front-storage' || zone === 'over-axle' || zone === 'rear-storage'
}

export function isVehicleZone(zone: LoadZone): boolean {
  return zone === 'cab' || zone === 'cargo-bed'
}

/**
 * Tongue-weight contribution of a point load on the trailer.
 * Coupler is x=0, axle is x=L. Load at the coupler contributes 100%; load at the axle contributes 0%.
 * Load behind the axle unloads the tongue.
 */
export function tongueContributionLb(weightLb: number, positionFromCouplerIn: number, couplerToAxleIn: number): number {
  if (couplerToAxleIn <= 0) return 0
  return (weightLb * (couplerToAxleIn - positionFromCouplerIn)) / couplerToAxleIn
}

export function emptyCgFromCouplerIn(trailer: Trailer): number {
  if (trailer.dryWeightLb <= 0) return trailer.couplerToAxleIn
  const tongueFraction = trailer.emptyTongueLb / trailer.dryWeightLb
  return trailer.couplerToAxleIn * (1 - tongueFraction)
}
