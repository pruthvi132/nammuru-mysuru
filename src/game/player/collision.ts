import type * as THREE from 'three'
import type { AABB } from '../boxes'
import { active } from '../districts/active'
import { obbLocal } from '../boxes'

/** Push a circle (the player) out of any static AABB it overlaps, in XZ. */
export function resolveCircle(pos: THREE.Vector3, r: number) {
  for (let pass = 0; pass < 2; pass++) {
    for (const b of active.def.colliders) {
      if (b.min[1] > pos.y + 1.6 || b.max[1] < pos.y + 0.3) continue
      if (b.obb) {
        if (pos.x < b.min[0] - r || pos.x > b.max[0] + r || pos.z < b.min[2] - r || pos.z > b.max[2] + r) continue
        pushOutTurned(pos, r, b.obb)
        continue
      }
      const cx = Math.min(Math.max(pos.x, b.min[0]), b.max[0])
      const cz = Math.min(Math.max(pos.z, b.min[2]), b.max[2])
      const dx = pos.x - cx
      const dz = pos.z - cz
      const d2 = dx * dx + dz * dz
      if (d2 >= r * r) continue
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2)
        pos.x += (dx / d) * (r - d)
        pos.z += (dz / d) * (r - d)
      } else {
        const l = pos.x - b.min[0]
        const rr = b.max[0] - pos.x
        const n = pos.z - b.min[2]
        const s = b.max[2] - pos.z
        const m = Math.min(l, rr, n, s)
        if (m === l) pos.x = b.min[0] - r
        else if (m === rr) pos.x = b.max[0] + r
        else if (m === n) pos.z = b.min[2] - r
        else pos.z = b.max[2] + r
      }
    }
  }
}

/** The same push, for a box turned to follow its street (worked in the box's own frame). */
function pushOutTurned(pos: THREE.Vector3, r: number, o: NonNullable<AABB['obb']>) {
  const [lx, lz] = obbLocal(o, pos.x, pos.z)
  const cx = Math.min(Math.max(lx, -o.hx), o.hx)
  const cz = Math.min(Math.max(lz, -o.hz), o.hz)
  const dx = lx - cx
  const dz = lz - cz
  const d2 = dx * dx + dz * dz
  if (d2 >= r * r) return
  let px = 0
  let pz = 0
  if (d2 > 1e-8) {
    const d = Math.sqrt(d2)
    px = (dx / d) * (r - d)
    pz = (dz / d) * (r - d)
  } else {
    // inside: out through the nearest face
    const m = Math.min(o.hx - lx, lx + o.hx, o.hz - lz, lz + o.hz)
    if (m === o.hx - lx) px = o.hx - lx + r
    else if (m === lx + o.hx) px = -(lx + o.hx + r)
    else if (m === o.hz - lz) pz = o.hz - lz + r
    else pz = -(lz + o.hz + r)
  }
  // back to the world: local x axis is (c, -s), local z axis is (s, c)
  pos.x += px * o.c + pz * o.s
  pos.z += -px * o.s + pz * o.c
}

/** Distance along a ray to the first static AABB, for camera collision. */
export function rayDistance(o: THREE.Vector3, d: THREE.Vector3, max: number) {
  let best = max
  for (const b of active.def.colliders) {
    let tmin = 0
    let tmax = best
    let hit = true
    // a turned box is tested in its own frame: the ray turned with it, the box square to its axes
    const q = b.obb
    const ox = q ? (o.x - q.x) * q.c - (o.z - q.z) * q.s : o.x
    const oz = q ? (o.x - q.x) * q.s + (o.z - q.z) * q.c : o.z
    const dx = q ? d.x * q.c - d.z * q.s : d.x
    const dz = q ? d.x * q.s + d.z * q.c : d.z
    const lo0 = q ? -q.hx : b.min[0]
    const hi0 = q ? q.hx : b.max[0]
    const lo2 = q ? -q.hz : b.min[2]
    const hi2 = q ? q.hz : b.max[2]
    for (let a = 0; a < 3; a++) {
      const oa = a === 0 ? ox : a === 1 ? o.y : oz
      const da = a === 0 ? dx : a === 1 ? d.y : dz
      const lo = a === 0 ? lo0 : a === 1 ? b.min[1] : lo2
      const hi = a === 0 ? hi0 : a === 1 ? b.max[1] : hi2
      if (Math.abs(da) < 1e-8) {
        if (oa < lo || oa > hi) {
          hit = false
          break
        }
      } else {
        let t1 = (lo - oa) / da
        let t2 = (hi - oa) / da
        if (t1 > t2) [t1, t2] = [t2, t1]
        tmin = Math.max(tmin, t1)
        tmax = Math.min(tmax, t2)
        if (tmin > tmax) {
          hit = false
          break
        }
      }
    }
    if (hit && tmin > 0.05 && tmin < best) best = tmin
  }
  return best
}
