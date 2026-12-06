import { describe, expect, it } from 'vitest'
import { mysuruWeekday, palaceLitTarget } from './illumination'

// Sunday 6 December 2026, 19:30 in Mysuru = 14:00 UTC
const SUNDAY_EVENING = Date.UTC(2026, 11, 6, 14, 0)
const SATURDAY_EVENING = Date.UTC(2026, 11, 5, 14, 0)

describe('Amba Vilas illumination', () => {
  it('knows the day in Mysuru, wherever you are', () => {
    expect(mysuruWeekday(SUNDAY_EVENING)).toBe(0)
    // 23:00 UTC on Saturday is already 4:30 am Sunday in Mysuru
    expect(mysuruWeekday(Date.UTC(2026, 11, 5, 23, 0))).toBe(0)
  })
  it('lights up 7 to 8 pm on Sundays', () => {
    expect(palaceLitTarget(19.5, SUNDAY_EVENING)).toBe(1)
    expect(palaceLitTarget(19, SUNDAY_EVENING)).toBe(1)
    expect(palaceLitTarget(18.9, SUNDAY_EVENING)).toBe(0)
    expect(palaceLitTarget(20, SUNDAY_EVENING)).toBe(0)
  })
  it('stays dark on other evenings', () => {
    expect(palaceLitTarget(19.5, SATURDAY_EVENING)).toBe(0)
  })
})
