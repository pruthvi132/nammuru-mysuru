import { describe, expect, test } from 'vitest'
import { BOUNDS } from './layout'
import { getDistrict } from './districts/active'
import './districts/palace'
import './districts/gokulam'
import './districts/market'
import './districts/manasagangotri'
import './districts/chamundi'
import { STAMPABLE, cleanStamps, mergeStamps, placesHere } from './passport'

describe('passport', () => {
  test('every place in the guide can be stamped by walking there', () => {
    const unreachable: string[] = []
    for (const p of STAMPABLE) {
      const def = getDistrict(p.district)
      const l = def.landmarks.find((x) => x.label === p.label)
      // a spot inside its landmark circle, within the walkable area, where no earlier landmark wins
      let ok = false
      if (l)
        for (let a = 0; a < 24 && !ok; a++)
          for (let r = 0; r <= 1 && !ok; r += 0.1) {
            const x = l.x + Math.cos((a / 24) * Math.PI * 2) * l.r * r
            const z = l.z + Math.sin((a / 24) * Math.PI * 2) * l.r * r
            const first = def.landmarks.find((m) => Math.hypot(m.x - x, m.z - z) < m.r)
            if (first?.label === p.label && Math.abs(x) <= BOUNDS && Math.abs(z) <= BOUNDS) ok = true
          }
      // or the guide's own standing spot, pulled inside the walkable area
      if (!ok) {
        const sx = Math.min(BOUNDS, Math.max(-BOUNDS, p.stand[0]))
        const sz = Math.min(BOUNDS, Math.max(-BOUNDS, p.stand[1]))
        ok = placesHere(p.district, def.area, { x: sx, z: sz })[0]?.id === p.id
      }
      if (!ok) unreachable.push(p.id)
    }
    expect(unreachable).toEqual([])
  })

  test('merging keeps every stamp, at its earliest time', () => {
    expect(mergeStamps({ paras: 5, soda: 9 }, { paras: 3, malgudi: 7 })).toEqual({ paras: 3, soda: 9, malgudi: 7 })
  })

  test('stored stamps are cleaned: unknown places and bad values dropped', () => {
    expect(cleanStamps({ paras: 1, nowhere: 2, soda: 'x', malgudi: -1 })).toEqual({ paras: 1 })
    expect(cleanStamps([1, 2])).toEqual({})
    expect(cleanStamps(null)).toEqual({})
  })
})
