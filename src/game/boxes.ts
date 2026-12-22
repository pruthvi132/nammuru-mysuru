// Colliders: plain boxes, and boxes turned to follow a street that isn't north-south.

/**
 * A collider: an axis-aligned box, or (with `obb`) a box turned about the vertical to follow a street that isn't
 * north-south. `min`/`max` always hold the box that encloses it, so a quick test against them stays valid.
 */
export type AABB = {
  min: [number, number, number]
  max: [number, number, number]
  obb?: { x: number; z: number; hx: number; hz: number; c: number; s: number }
}

/**
 * A w × d box centred on (cx, cz), turned by `rot` (three.js rotation.y: its local +Z faces (sin rot, cos rot)).
 * Square turns come out as plain boxes.
 */
export function turnedBox(cx: number, cz: number, w: number, d: number, rot: number, y0 = 0, y1 = 30): AABB {
  const c = Math.cos(rot)
  const s = Math.sin(rot)
  const hx = w / 2
  const hz = d / 2
  const ex = Math.abs(c) * hx + Math.abs(s) * hz
  const ez = Math.abs(s) * hx + Math.abs(c) * hz
  const square = Math.abs(c) < 1e-6 || Math.abs(s) < 1e-6
  return {
    min: [cx - ex, y0, cz - ez],
    max: [cx + ex, y1, cz + ez],
    ...(square ? {} : { obb: { x: cx, z: cz, hx, hz, c, s } }),
  }
}

/** World point → the turned box's own frame (x along its width, z along its depth). */
export function obbLocal(o: NonNullable<AABB['obb']>, x: number, z: number): [number, number] {
  const dx = x - o.x
  const dz = z - o.z
  return [dx * o.c - dz * o.s, dx * o.s + dz * o.c]
}
