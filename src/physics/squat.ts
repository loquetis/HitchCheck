import type { GaugeStatus, Point, SquatCalibration, SquatMarkers, SquatResult } from '../types'

export function gapPx(arch: Point, wheel: Point, groundY: number): number {
  const wheelGap = Math.abs(wheel.y - arch.y)
  const groundGap = Math.abs(groundY - arch.y)
  // Prefer wheel-center to arch when the wheel marker is plausible; otherwise use ground.
  if (wheelGap > 4) return wheelGap
  return groundGap
}

export function inchesPerPixel(calibration: SquatCalibration, baselineRearGapPx: number): number {
  if (calibration.tireDiameterIn > 0 && calibration.tireDiameterPx > 0) {
    return calibration.tireDiameterIn / calibration.tireDiameterPx
  }
  if (calibration.archHeightIn > 0 && baselineRearGapPx > 0) {
    return calibration.archHeightIn / baselineRearGapPx
  }
  return 0
}

export function squatStatus(inches: number, amberAt: number, redAt: number): GaugeStatus {
  const mag = Math.abs(inches)
  if (mag > redAt) return 'red'
  if (mag > amberAt) return 'amber'
  return 'green'
}

export function worstStatus(a: GaugeStatus, b: GaugeStatus): GaugeStatus {
  if (a === 'red' || b === 'red') return 'red'
  if (a === 'amber' || b === 'amber') return 'amber'
  return 'green'
}

export function computeSquat(
  baseline: SquatMarkers,
  loaded: SquatMarkers,
  calibration: SquatCalibration,
): SquatResult {
  const baselineRearGapPx = gapPx(baseline.rearArch, baseline.rearWheel, baseline.groundY)
  const loadedRearGapPx = gapPx(loaded.rearArch, loaded.rearWheel, loaded.groundY)
  const baselineFrontGapPx = gapPx(baseline.frontArch, baseline.frontWheel, baseline.groundY)
  const loadedFrontGapPx = gapPx(loaded.frontArch, loaded.frontWheel, loaded.groundY)

  const scale = inchesPerPixel(calibration, baselineRearGapPx)
  const baselineRearGapIn = baselineRearGapPx * scale
  const loadedRearGapIn = loadedRearGapPx * scale
  const baselineFrontGapIn = baselineFrontGapPx * scale
  const loadedFrontGapIn = loadedFrontGapPx * scale

  const rearSquatIn = baselineRearGapIn - loadedRearGapIn
  const frontLiftIn = loadedFrontGapIn - baselineFrontGapIn
  const rearSquatPct = baselineRearGapIn > 0 ? (rearSquatIn / baselineRearGapIn) * 100 : 0
  const frontLiftPct = baselineFrontGapIn > 0 ? (frontLiftIn / baselineFrontGapIn) * 100 : 0

  const rearStatus = squatStatus(rearSquatIn, 1.5, 2.5)
  const frontStatus = squatStatus(frontLiftIn, 1.0, 1.75)
  const notes: string[] = []

  if (scale <= 0) {
    notes.push('Enter tire diameter or baseline wheel-arch height so pixel gaps can be converted to inches.')
  }
  if (rearSquatIn > 2.5) {
    notes.push('Rear squat exceeds 2.5 in. Reduce tongue or bed load, or add / increase weight-distribution.')
  } else if (rearSquatIn > 1.5) {
    notes.push('Rear squat is in the caution band. Confirm tongue weight and consider WDH if the vehicle supports it.')
  } else if (rearSquatIn >= 0) {
    notes.push('Rear squat is within the typical 0–1.5 in comfort band for a properly loaded hitch.')
  } else {
    notes.push('Rear ride height increased after hitching. Recheck marker placement on both photos.')
  }

  if (frontLiftIn > 1.75) {
    notes.push('Front nose-lift is high. That unloads the steer axle and raises sway risk.')
  } else if (frontLiftIn > 1.0) {
    notes.push('Front lift is noticeable. A WDH should restore most of the unhitched front ride height.')
  }

  return {
    inchesPerPixel: scale,
    baselineRearGapIn,
    loadedRearGapIn,
    baselineFrontGapIn,
    loadedFrontGapIn,
    rearSquatIn,
    frontLiftIn,
    rearSquatPct,
    frontLiftPct,
    rearStatus,
    frontStatus,
    overallStatus: worstStatus(rearStatus, frontStatus),
    notes,
  }
}

export function defaultMarkers(width: number, height: number): SquatMarkers {
  return {
    frontArch: { x: width * 0.28, y: height * 0.52 },
    rearArch: { x: width * 0.72, y: height * 0.52 },
    frontWheel: { x: width * 0.28, y: height * 0.7 },
    rearWheel: { x: width * 0.72, y: height * 0.7 },
    groundY: height * 0.82,
  }
}
