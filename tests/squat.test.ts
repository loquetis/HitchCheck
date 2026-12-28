import { describe, expect, it } from 'vitest'
import { computeSquat, gapPx, inchesPerPixel, squatStatus } from '../src/physics/squat'
import type { SquatMarkers } from '../src/types'

const baseline: SquatMarkers = {
  frontArch: { x: 100, y: 200 },
  rearArch: { x: 400, y: 200 },
  frontWheel: { x: 100, y: 280 },
  rearWheel: { x: 400, y: 280 },
  groundY: 320,
}

const loaded: SquatMarkers = {
  frontArch: { x: 100, y: 190 },
  rearArch: { x: 400, y: 220 },
  frontWheel: { x: 100, y: 280 },
  rearWheel: { x: 400, y: 280 },
  groundY: 320,
}

describe('squat geometry', () => {
  it('measures arch-to-wheel gap in pixels', () => {
    expect(gapPx(baseline.rearArch, baseline.rearWheel, baseline.groundY)).toBe(80)
  })

  it('calibrates inches per pixel from tire diameter', () => {
    expect(inchesPerPixel({ tireDiameterIn: 32, tireDiameterPx: 160, archHeightIn: 8 }, 80)).toBeCloseTo(0.2)
  })

  it('falls back to arch height when tire pixels are missing', () => {
    expect(inchesPerPixel({ tireDiameterIn: 32, tireDiameterPx: 0, archHeightIn: 8 }, 80)).toBeCloseTo(0.1)
  })

  it('computes rear squat and front lift in inches', () => {
    const result = computeSquat(baseline, loaded, { tireDiameterIn: 32, tireDiameterPx: 160, archHeightIn: 8 })
    // baseline rear gap 80px * 0.2 = 16 in; loaded rear gap 60px * 0.2 = 12 in; squat = 4 in
    expect(result.rearSquatIn).toBeCloseTo(4)
    // baseline front gap 80px; loaded front gap 90px; lift = 2 in
    expect(result.frontLiftIn).toBeCloseTo(2)
    expect(result.rearStatus).toBe('red')
    expect(result.frontStatus).toBe('red')
  })

  it('uses driveway-safe thresholds', () => {
    expect(squatStatus(1.0, 1.5, 2.5)).toBe('green')
    expect(squatStatus(1.8, 1.5, 2.5)).toBe('amber')
    expect(squatStatus(2.6, 1.5, 2.5)).toBe('red')
  })
})
