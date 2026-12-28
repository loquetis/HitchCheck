import {
  TONGUE_SAFE_MAX_PCT,
  TONGUE_SAFE_MIN_PCT,
  TONGUE_TARGET_PCT,
  WATER_LB_PER_GAL,
  type CargoItem,
  type GaugeStatus,
  type LoadZone,
  type PhysicsInput,
  type PhysicsResult,
  type Recommendation,
  type SwayLevel,
  type TongueBand,
  type Trailer,
  type TowVehicle,
} from '../types'
import { isTrailerZone, isVehicleZone, round1, tongueContributionLb } from './geometry'

const EMPTY_ZONES: Record<LoadZone, number> = {
  cab: 0,
  'cargo-bed': 0,
  tongue: 0,
  'front-storage': 0,
  'over-axle': 0,
  'rear-storage': 0,
}

export function waterWeightLb(gallons: number, fillPct: number): number {
  const pct = Math.min(100, Math.max(0, fillPct)) / 100
  return gallons * pct * WATER_LB_PER_GAL
}

export function tankWaterWeightLb(trailer: Trailer, freshPct: number, grayPct: number, blackPct: number): number {
  return (
    waterWeightLb(trailer.freshGal, freshPct) +
    waterWeightLb(trailer.grayGal, grayPct) +
    waterWeightLb(trailer.blackGal, blackPct)
  )
}

export function hitchAxleDeltas(
  tongueLb: number,
  wheelbaseIn: number,
  overhangIn: number,
): { rearDeltaLb: number; frontDeltaLb: number } {
  if (wheelbaseIn <= 0) {
    return { rearDeltaLb: tongueLb, frontDeltaLb: 0 }
  }
  const rearDeltaLb = (tongueLb * (wheelbaseIn + overhangIn)) / wheelbaseIn
  const frontDeltaLb = -(tongueLb * overhangIn) / wheelbaseIn
  return { rearDeltaLb, frontDeltaLb }
}

export function wdhRestoreLb(
  tongueLb: number,
  wheelbaseIn: number,
  overhangIn: number,
  enabled: boolean,
  transferPct: number,
): number {
  if (!enabled || wheelbaseIn <= 0) return 0
  const pct = Math.min(100, Math.max(0, transferPct)) / 100
  return pct * tongueLb * (overhangIn / wheelbaseIn)
}

export function tongueBand(pct: number): TongueBand {
  if (pct < TONGUE_SAFE_MIN_PCT) return 'low'
  if (pct > TONGUE_SAFE_MAX_PCT) return 'high'
  return 'safe'
}

export function swayRiskLevel(score: number): SwayLevel {
  if (score < 25) return 'low'
  if (score < 50) return 'moderate'
  if (score < 75) return 'high'
  return 'severe'
}

export function gaugeFromMargin(margin: number, amberBelow: number): GaugeStatus {
  if (margin < 0) return 'red'
  if (margin < amberBelow) return 'amber'
  return 'green'
}

function vehicleCargoAxleSplit(item: CargoItem, vehicle: TowVehicle): { front: number; rear: number } {
  const wb = Math.max(vehicle.wheelbaseIn, 1)
  if (item.zone === 'cab') {
    const pos = item.positionIn
    const rearShare = Math.min(0.45, Math.max(0.2, pos / wb))
    return { front: item.weightLb * (1 - rearShare), rear: item.weightLb * rearShare }
  }
  // Bed / cargo area: interpolate from mid-cab to hitch.
  const pos = item.positionIn > 0 ? item.positionIn : vehicle.wheelbaseIn
  const rearShare = Math.min(1.15, Math.max(0.55, pos / wb))
  const frontShare = 1 - Math.min(1, rearShare)
  const rear = item.weightLb * rearShare
  const front = item.weightLb * frontShare
  // If cargo sits behind the rear axle, the rear axle sees more than the cargo weight.
  if (pos > wb) {
    const extra = item.weightLb * ((pos - wb) / wb)
    return { front: front - extra, rear: rear + extra }
  }
  return { front, rear }
}

export function computeSwayScore(args: {
  tonguePct: number
  loadedTrailerLb: number
  loadedVehicleLb: number
  rearStorageLb: number
  payloadMarginLb: number
  payloadCapacityLb: number
  rearGawrMarginLb: number
  wdhEnabled: boolean
  tongueLb: number
}): number {
  let score = 0
  const { tonguePct } = args

  if (tonguePct < 8) score += 42
  else if (tonguePct < 10) score += 28
  else if (tonguePct < 12) score += 10
  else if (tonguePct <= 15) score += 0
  else if (tonguePct <= 17) score += 12
  else score += 22

  const ratio = args.loadedVehicleLb > 0 ? args.loadedTrailerLb / args.loadedVehicleLb : 2
  if (ratio > 1.25) score += 24
  else if (ratio > 1.0) score += 14
  else if (ratio > 0.85) score += 6

  const rearShare = args.loadedTrailerLb > 0 ? args.rearStorageLb / args.loadedTrailerLb : 0
  if (rearShare > 0.18) score += 16
  else if (rearShare > 0.1) score += 8

  if (args.payloadCapacityLb > 0 && args.payloadMarginLb / args.payloadCapacityLb < 0.08) score += 10
  if (args.rearGawrMarginLb < 0) score += 14
  if (!args.wdhEnabled && args.tongueLb > 500) score += 8

  return Math.min(100, Math.round(score))
}

function moveWeightAdvice(
  trailer: Trailer,
  cargo: CargoItem[],
  tongueLb: number,
  loadedTrailerLb: number,
): Recommendation | null {
  if (loadedTrailerLb <= 0) return null
  const pct = (tongueLb / loadedTrailerLb) * 100
  if (pct >= TONGUE_SAFE_MIN_PCT) return null

  const targetTongue = (TONGUE_TARGET_PCT / 100) * loadedTrailerLb
  const needLb = targetTongue - tongueLb
  const rearItems = cargo.filter((c) => c.zone === 'rear-storage' && c.weightLb > 0)
  const rearCargo = rearItems.reduce((s, c) => s + c.weightLb, 0)
  const fromPos =
    rearItems.length > 0
      ? rearItems.reduce((s, c) => s + c.positionIn * c.weightLb, 0) / rearCargo
      : trailer.couplerToAxleIn + 48
  const toPos = Math.max(24, trailer.couplerToAxleIn * 0.35)
  const lever = (fromPos - toPos) / Math.max(trailer.couplerToAxleIn, 1)
  if (lever <= 0) return null
  const moveLb = Math.min(rearCargo || needLb / lever, Math.max(10, needLb / lever))
  const newTongue = tongueLb + moveLb * lever
  const newPct = (newTongue / loadedTrailerLb) * 100

  return {
    id: 'move-forward',
    severity: pct < 8 ? 'red' : 'amber',
    title: 'Raise tongue weight',
    detail: `Move ${Math.round(moveLb)} lb from rear storage forward of the axle to raise tongue weight from ${pct.toFixed(1)}% to ${newPct.toFixed(1)}%.`,
  }
}

export function buildRecommendations(result: Omit<PhysicsResult, 'recommendations'>, input: PhysicsInput): Recommendation[] {
  const recs: Recommendation[] = []
  const { vehicle, trailer, cargo } = input

  const move = moveWeightAdvice(trailer, cargo, result.tongueWeightLb, result.loadedTrailerWeightLb)
  if (move) recs.push(move)

  if (result.tongueBand === 'high') {
    recs.push({
      id: 'tongue-high',
      severity: result.tongueWeightPct > 17 ? 'red' : 'amber',
      title: 'Tongue weight is high',
      detail: `Tongue weight is ${result.tongueWeightPct.toFixed(1)}% of loaded trailer weight. Shift cargo aft toward the axle, or drain tanks mounted ahead of the axle, to return to the 10–15% band.`,
    })
  }

  if (result.tongueWeightLb > vehicle.maxTongueLb) {
    recs.push({
      id: 'max-tongue',
      severity: 'red',
      title: 'Hitch tongue rating exceeded',
      detail: `Actual tongue weight ${Math.round(result.tongueWeightLb)} lb exceeds the vehicle max tongue rating of ${vehicle.maxTongueLb} lb.`,
    })
  }

  if (result.loadedTrailerWeightLb > trailer.gvwrLb) {
    recs.push({
      id: 'trailer-gvwr',
      severity: 'red',
      title: 'Trailer GVWR exceeded',
      detail: `Loaded trailer weight ${Math.round(result.loadedTrailerWeightLb)} lb is over the trailer GVWR of ${trailer.gvwrLb} lb. Remove cargo or water before towing.`,
    })
  }

  if (result.payloadMarginLb < 0) {
    recs.push({
      id: 'payload',
      severity: 'red',
      title: 'Tow vehicle payload exceeded',
      detail: `Payload is over by ${Math.round(-result.payloadMarginLb)} lb. Tongue weight, passengers, and bed cargo all count against the door-sticker payload.`,
    })
  } else if (result.payloadMarginLb < vehicle.payloadCapacityLb * 0.1) {
    recs.push({
      id: 'payload-tight',
      severity: 'amber',
      title: 'Payload margin is thin',
      detail: `Only ${Math.round(result.payloadMarginLb)} lb of payload remains. Leave a reserve for passengers, fuel, and hitch hardware.`,
    })
  }

  if (result.rearGawrMarginLb < 0) {
    recs.push({
      id: 'rear-gawr',
      severity: 'red',
      title: 'Rear GAWR exceeded',
      detail: `Rear axle load ${Math.round(result.rearAxleLoadLb)} lb exceeds rear GAWR ${vehicle.rearGawrLb} lb. Reduce tongue or bed load${vehicle.wdhSupported ? ', or increase WDH transfer' : ''}.`,
    })
  }

  if (result.gcwrMarginLb < 0) {
    recs.push({
      id: 'gcwr',
      severity: 'red',
      title: 'GCWR exceeded',
      detail: `Combined weight ${Math.round(result.combinedWeightLb)} lb exceeds GCWR ${vehicle.gcwrLb} lb.`,
    })
  }

  if (result.towCapacityMarginLb < 0) {
    recs.push({
      id: 'tow-cap',
      severity: 'red',
      title: 'Towing capacity exceeded',
      detail: `Loaded trailer ${Math.round(result.loadedTrailerWeightLb)} lb exceeds max towing capacity ${vehicle.maxTowingLb} lb.`,
    })
  }

  if (vehicle.wdhSupported && !input.wdh.enabled && result.tongueWeightLb >= 500) {
    recs.push({
      id: 'wdh',
      severity: 'amber',
      title: 'Consider a weight-distribution hitch',
      detail: `Tongue weight is ${Math.round(result.tongueWeightLb)} lb. This vehicle supports WDH; distributing load restores front-axle grip and reduces rear squat.`,
    })
  }

  if (result.swayRiskLevel === 'high' || result.swayRiskLevel === 'severe') {
    recs.push({
      id: 'sway',
      severity: result.swayRiskLevel === 'severe' ? 'red' : 'amber',
      title: `Sway risk is ${result.swayRiskLevel}`,
      detail: 'Keep tongue weight in the 10–15% band, put heavy cargo over or ahead of the trailer axle, and avoid a light tow vehicle relative to the trailer.',
    })
  }

  if (recs.length === 0) {
    recs.push({
      id: 'ok',
      severity: 'green',
      title: 'Load looks tow-ready',
      detail: 'Tongue weight, payload, axle ratings, and combined weight are inside the modeled limits. Recheck after any cargo change and confirm with a scale when you can.',
    })
  }

  return recs
}

export function computePhysics(input: PhysicsInput): PhysicsResult {
  const { vehicle, trailer, cargo, tanks, wdh, propaneFillPct } = input
  const zoneWeights = { ...EMPTY_ZONES }

  let cargoTrailerLb = 0
  let cargoVehicleLb = 0
  let tongueFromCargo = 0
  let vehicleFrontCargo = 0
  let vehicleRearCargo = 0

  for (const item of cargo) {
    zoneWeights[item.zone] += item.weightLb
    if (isTrailerZone(item.zone)) {
      cargoTrailerLb += item.weightLb
      tongueFromCargo += tongueContributionLb(item.weightLb, item.positionIn, trailer.couplerToAxleIn)
    } else if (isVehicleZone(item.zone)) {
      cargoVehicleLb += item.weightLb
      const split = vehicleCargoAxleSplit(item, vehicle)
      vehicleFrontCargo += split.front
      vehicleRearCargo += split.rear
    }
  }

  const freshLb = waterWeightLb(trailer.freshGal, tanks.freshPct)
  const grayLb = waterWeightLb(trailer.grayGal, tanks.grayPct)
  const blackLb = waterWeightLb(trailer.blackGal, tanks.blackPct)
  const waterLb = freshLb + grayLb + blackLb
  const propaneLb = trailer.propaneLb * (Math.min(100, Math.max(0, propaneFillPct)) / 100)
  const batteryLb = trailer.batteryLb

  const tongueFromWater =
    tongueContributionLb(freshLb, trailer.freshPosIn, trailer.couplerToAxleIn) +
    tongueContributionLb(grayLb, trailer.grayPosIn, trailer.couplerToAxleIn) +
    tongueContributionLb(blackLb, trailer.blackPosIn, trailer.couplerToAxleIn)
  const tongueFromPropane = tongueContributionLb(propaneLb, trailer.propanePosIn, trailer.couplerToAxleIn)
  const tongueFromBattery = tongueContributionLb(batteryLb, trailer.batteryPosIn, trailer.couplerToAxleIn)

  const loadedTrailerWeightLb =
    trailer.dryWeightLb + cargoTrailerLb + waterLb + propaneLb + batteryLb
  const tongueWeightLb =
    trailer.emptyTongueLb + tongueFromCargo + tongueFromWater + tongueFromPropane + tongueFromBattery
  const tongueWeightPct = loadedTrailerWeightLb > 0 ? (tongueWeightLb / loadedTrailerWeightLb) * 100 : 0

  const { rearDeltaLb, frontDeltaLb } = hitchAxleDeltas(
    tongueWeightLb,
    vehicle.wheelbaseIn,
    vehicle.hitchOverhangIn,
  )
  const restore = wdhRestoreLb(
    tongueWeightLb,
    vehicle.wheelbaseIn,
    vehicle.hitchOverhangIn,
    wdh.enabled && vehicle.wdhSupported,
    wdh.transferPct,
  )

  const frontEmpty = vehicle.curbWeightLb * vehicle.frontEmptySplit
  const rearEmpty = vehicle.curbWeightLb * vehicle.rearEmptySplit
  const frontAxleLoadLb = frontEmpty + vehicleFrontCargo + frontDeltaLb + restore
  const rearAxleLoadLb = rearEmpty + vehicleRearCargo + rearDeltaLb - restore

  const payloadUsedLb = cargoVehicleLb + tongueWeightLb
  const loadedVehicleWeightLb = vehicle.curbWeightLb + payloadUsedLb
  const payloadMarginLb = vehicle.payloadCapacityLb - payloadUsedLb
  const combinedWeightLb = loadedVehicleWeightLb + loadedTrailerWeightLb - tongueWeightLb
  const gcwrMarginLb = vehicle.gcwrLb - combinedWeightLb
  const rearGawrMarginLb = vehicle.rearGawrLb - rearAxleLoadLb
  const frontGawrMarginLb = vehicle.frontGawrLb - frontAxleLoadLb
  const trailerGvwrMarginLb = trailer.gvwrLb - loadedTrailerWeightLb
  const towCapacityMarginLb = vehicle.maxTowingLb - loadedTrailerWeightLb
  const maxTongueMarginLb = vehicle.maxTongueLb - tongueWeightLb

  const swayRiskScore = computeSwayScore({
    tonguePct: tongueWeightPct,
    loadedTrailerLb: loadedTrailerWeightLb,
    loadedVehicleLb: loadedVehicleWeightLb,
    rearStorageLb: zoneWeights['rear-storage'],
    payloadMarginLb,
    payloadCapacityLb: vehicle.payloadCapacityLb,
    rearGawrMarginLb,
    wdhEnabled: wdh.enabled && vehicle.wdhSupported,
    tongueLb: tongueWeightLb,
  })

  const partial: Omit<PhysicsResult, 'recommendations'> = {
    loadedTrailerWeightLb,
    trailerGvwrMarginLb,
    waterWeightLb: waterLb,
    cargoTrailerLb,
    cargoVehicleLb,
    tongueWeightLb,
    tongueWeightPct,
    tongueBand: tongueBand(tongueWeightPct),
    hitchRearDeltaLb: rearDeltaLb,
    hitchFrontDeltaLb: frontDeltaLb,
    wdhRestoreLb: restore,
    frontAxleLoadLb,
    rearAxleLoadLb,
    rearGawrMarginLb,
    frontGawrMarginLb,
    loadedVehicleWeightLb,
    payloadUsedLb,
    payloadMarginLb,
    combinedWeightLb,
    gcwrMarginLb,
    towCapacityMarginLb,
    maxTongueMarginLb,
    swayRiskScore,
    swayRiskLevel: swayRiskLevel(swayRiskScore),
    zoneWeights,
  }

  return {
    ...partial,
    recommendations: buildRecommendations(partial, input),
  }
}

export function formatLb(value: number): string {
  return `${Math.round(value).toLocaleString()} lb`
}

export function formatPct(value: number): string {
  return `${round1(value).toFixed(1)}%`
}
