import { describe, expect, it } from 'vitest'
import { lightsLabel, untilLights } from './lights'

// IST wall-clock time → epoch ms
const ist = (y: number, mo: number, d: number, h: number, mi = 0) => Date.UTC(y, mo - 1, d, h, mi) - 5.5 * 3_600_000

describe('palace lights countdown', () => {
  it('is lit on Sunday between 7 and 8 PM', () => {
    expect(untilLights(ist(2026, 12, 6, 19, 30))).toBe(0) // 6 Dec 2026 is a Sunday
    expect(lightsLabel(0)).toBe('LIT RIGHT NOW')
  })
  it('counts to this Sunday from earlier in the week', () => {
    expect(untilLights(ist(2026, 12, 5, 19))).toBe(24 * 3_600_000) // Saturday 7 PM
    expect(untilLights(ist(2026, 12, 6, 18, 30))).toBe(30 * 60_000)
  })
  it('counts to next Sunday after the lights go off', () => {
    expect(untilLights(ist(2026, 12, 6, 20))).toBe(7 * 24 * 3_600_000 - 3_600_000)
  })
  it('labels days, hours and minutes', () => {
    expect(lightsLabel(26 * 3_600_000)).toBe('IN 1D 2H')
    expect(lightsLabel(90 * 60_000)).toBe('IN 1H 30M')
    expect(lightsLabel(5 * 60_000)).toBe('IN 5 MIN')
  })
})
