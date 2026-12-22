import { describe, expect, it } from 'vitest'
import '../index'
import { activateDistrict, active } from '../active'
import { findPath } from '../../nav'
import { obbLocal } from '../../boxes'
import { PLACES } from '../../nammuru/places'
import { SPOTS } from '../../people/spots'
import { streetKind } from './streets'

activateDistrict('palace')
const d = active.def

/** Inside something you'd bump into (at body height), with a little room. */
const blocked = (x: number, z: number, r = 0.3) =>
  d.colliders.some((b) => {
    if (b.min[1] > 1.6 || b.max[1] < 0.3) return false
    if (b.obb) {
      const [lx, lz] = obbLocal(b.obb, x, z)
      return Math.abs(lx) < b.obb.hx + r && Math.abs(lz) < b.obb.hz + r
    }
    return x > b.min[0] - r && x < b.max[0] + r && z > b.min[2] - r && z < b.max[2] + r
  })

const reachable = (x: number, z: number) => {
  const p = findPath(d.spawn.x, d.spawn.z, x, z)
  if (!p) return false
  const [ex, ez] = p[p.length - 1]
  return Math.hypot(ex - x, ez - z) < 1.5
}

describe('the Palace Quarter on its real streets', () => {
  it('starts you, and brings travellers in, somewhere clear', () => {
    for (const p of [d.spawn, d.arrival]) {
      expect(blocked(p.x, p.z)).toBe(false)
      expect(streetKind(p.x, p.z)).not.toBe('road')
    }
  })

  it('can walk you to every place in the guide, and each one has its landmark', () => {
    for (const p of PLACES.filter((q) => q.district === 'palace')) {
      expect(blocked(p.stand[0], p.stand[1]), p.id).toBe(false)
      expect(reachable(p.stand[0], p.stand[1]), p.id).toBe(true)
      expect(d.landmarks.some((l) => l.label === p.label), p.id).toBe(true)
    }
  })

  it('has every hang-out spot on clear, reachable ground', () => {
    for (const [id, s] of Object.entries(SPOTS))
      s.slots.forEach(([x, z], i) => {
        expect(blocked(x, z), `${id} ${i}`).toBe(false)
        expect(reachable(x, z), `${id} ${i}`).toBe(true)
      })
  })

  it('never stands a building on a carriageway inside the quarter', () => {
    for (const b of d.colliders) {
      // tall things only (a parked tonga is meant to be on the road)
      if (b.max[1] - b.min[1] < 2.8 || b.min[1] > 0.5) continue
      const cx = (b.min[0] + b.max[0]) / 2
      const cz = (b.min[2] + b.max[2]) / 2
      if (Math.abs(cx) > 44 || Math.abs(cz) > 44) continue
      expect(streetKind(cx, cz), JSON.stringify(b).slice(0, 90)).not.toBe('road')
    }
  })
})
