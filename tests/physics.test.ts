import { describe, expect, it } from 'vitest'
import { PRESET_TRAILERS, PRESET_VEHICLES } from '../src/data/presets'
import {
  computePhysics,
  computeSwayScore,
  hitchAxleDeltas,
  swayRiskLevel,
  tankWaterWeightLb,
  waterWeightLb,
  wdhRestoreLb,
} from '../src/physics/engine'
import { tongueContributionLb } from '../src/physics/geometry'
import { WATER_LB_PER_GAL } from '../src/types'

const vehicle = PRESET_VEHICLES[1]
const trailer = PRESET_TRAILERS[0]

describe('water weight', () => {
  it('uses 8.34 lb per gallon', () => {
    expect(WATER_LB_PER_GAL).toBe(8.34)
    expect(waterWeightLb(10, 100)).toBeCloseTo(83.4)
    expect(waterWeightLb(40, 50)).toBeCloseTo(166.8)
  })

  it('sums tank fills', () => {
    const lb = tankWaterWeightLb(trailer, 100, 0, 50)
    expect(lb).toBeCloseTo(trailer.freshGal * 8.34 + trailer.blackGal * 0.5 * 8.34)
  })
})

describe('lever-arm tongue weight', () => {
  it('puts a coupler load entirely on the tongue and an axle load at zero', () => {
    expect(tongueContributionLb(100, 0, 160)).toBeCloseTo(100)
    expect(tongueContributionLb(100, 160, 160)).toBeCloseTo(0)
  })

  it('unloads the tongue when cargo sits behind the axle', () => {
    expect(tongueContributionLb(80, 200, 160)).toBeCloseTo(-20)
  })

  it('raises tongue weight when cargo moves forward', () => {
    const base = computePhysics({
      vehicle,
      trailer,
      cargo: [{ id: '1', name: 'crate', weightLb: 100, zone: 'rear-storage', positionIn: 210 }],
      tanks: { freshPct: 0, grayPct: 0, blackPct: 0 },
      wdh: { enabled: false, transferPct: 0 },
      propaneFillPct: 0,
    })
    const moved = computePhysics({
      vehicle,
      trailer,
      cargo: [{ id: '1', name: 'crate', weightLb: 100, zone: 'front-storage', positionIn: 60 }],
      tanks: { freshPct: 0, grayPct: 0, blackPct: 0 },
      wdh: { enabled: false, transferPct: 0 },
      propaneFillPct: 0,
    })
    expect(moved.tongueWeightLb).toBeGreaterThan(base.tongueWeightLb)
    expect(moved.tongueWeightPct).toBeGreaterThan(base.tongueWeightPct)
  })
})

describe('hitch lever arm and WDH', () => {
  it('adds more than tongue weight to the rear axle because the hitch sits behind it', () => {
    const { rearDeltaLb, frontDeltaLb } = hitchAxleDeltas(600, 145, 58)
    expect(rearDeltaLb).toBeCloseTo(600 * (145 + 58) / 145)
    expect(frontDeltaLb).toBeCloseTo(-(600 * 58) / 145)
    expect(rearDeltaLb + frontDeltaLb).toBeCloseTo(600)
  })

  it('WDH restores a share of front-axle unload', () => {
    const restore = wdhRestoreLb(600, 145, 58, true, 50)
    expect(restore).toBeCloseTo(0.5 * 600 * (58 / 145))
    expect(wdhRestoreLb(600, 145, 58, false, 50)).toBe(0)
  })

  it('lowers rear axle load when WDH is engaged', () => {
    const common = {
      vehicle,
      trailer,
      cargo: [],
      tanks: { freshPct: 0, grayPct: 0, blackPct: 0 },
      propaneFillPct: 0,
    }
    const off = computePhysics({ ...common, wdh: { enabled: false, transferPct: 80 } })
    const on = computePhysics({ ...common, wdh: { enabled: true, transferPct: 80 } })
    expect(on.rearAxleLoadLb).toBeLessThan(off.rearAxleLoadLb)
    expect(on.frontAxleLoadLb).toBeGreaterThan(off.frontAxleLoadLb)
    expect(on.wdhRestoreLb).toBeGreaterThan(0)
  })
})

describe('sway risk thresholds', () => {
  it('scores low tongue percentage as high risk', () => {
    const low = computeSwayScore({
      tonguePct: 7.5,
      loadedTrailerLb: 5000,
      loadedVehicleLb: 6000,
      rearStorageLb: 200,
      payloadMarginLb: 400,
      payloadCapacityLb: 1800,
      rearGawrMarginLb: 300,
      wdhEnabled: true,
      tongueLb: 375,
    })
    const safe = computeSwayScore({
      tonguePct: 13,
      loadedTrailerLb: 5000,
      loadedVehicleLb: 6200,
      rearStorageLb: 40,
      payloadMarginLb: 500,
      payloadCapacityLb: 1800,
      rearGawrMarginLb: 400,
      wdhEnabled: true,
      tongueLb: 650,
    })
    expect(low).toBeGreaterThan(safe)
    expect(swayRiskLevel(low)).not.toBe('low')
    expect(swayRiskLevel(10)).toBe('low')
    expect(swayRiskLevel(30)).toBe('moderate')
    expect(swayRiskLevel(60)).toBe('high')
    expect(swayRiskLevel(80)).toBe('severe')
  })
})
