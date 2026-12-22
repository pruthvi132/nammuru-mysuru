import { turnedBox, type AABB } from '../../boxes'

// The Palace Quarter's shops and houses were first built around one made-up crossroads. They're still drawn in that
// frame (their components didn't change); a Lot moves each one, whole, onto its real street: from a kerb point and
// facing in the old frame to a kerb point and facing on the real road.

export type Pose = { x: number; z: number; rot: number }
export type Lot = { from: Pose; to: Pose; scale?: number }

/** three.js rotation.y applied to a vector in XZ. */
export function turn(x: number, z: number, rot: number): [number, number] {
  const c = Math.cos(rot)
  const s = Math.sin(rot)
  return [x * c + z * s, -x * s + z * c]
}

const spin = (l: Lot) => l.to.rot - l.from.rot

/** Old-frame point → its place on the real street. */
export function lotPoint(l: Lot, x: number, z: number): [number, number] {
  const k = l.scale ?? 1
  const [dx, dz] = turn((x - l.from.x) * k, (z - l.from.z) * k, spin(l))
  return [l.to.x + dx, l.to.z + dz]
}

/** Real-street point → where it falls in the old frame (for surfaces worked out there). */
export function lotLocal(l: Lot, x: number, z: number): [number, number] {
  const k = l.scale ?? 1
  const [dx, dz] = turn(x - l.to.x, z - l.to.z, -spin(l))
  return [l.from.x + dx / k, l.from.z + dz / k]
}

/** The group transform that draws an old-frame component on its new street. */
export function lotGroup(l: Lot) {
  const k = l.scale ?? 1
  const [ox, oz] = turn(-l.from.x * k, -l.from.z * k, spin(l))
  return { position: [l.to.x + ox, 0, l.to.z + oz] as [number, number, number], rotation: [0, spin(l), 0] as [number, number, number], scale: k }
}

/** An old-frame collider, moved with its lot. */
export function lotBox(l: Lot, b: AABB): AABB {
  const k = l.scale ?? 1
  const [x, z] = lotPoint(l, (b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2)
  return turnedBox(x, z, (b.max[0] - b.min[0]) * k, (b.max[2] - b.min[2]) * k, spin(l), b.min[1], b.max[1])
}

/** An old-frame turn (a prop's facing), on its new street. */
export const lotRot = (l: Lot, rot: number) => rot + spin(l)
