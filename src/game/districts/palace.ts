import { BASE, colliders, LANDMARKS, LOTS, PARK, SHOPS, TREES, type AABB } from '../layout'
import { SPOTS } from '../people/spots'
import { registerDistrict, type Surface } from './active'
import { coworkLandmarks } from '../coworking'
import { lotLocal, lotPoint } from './palace/lots'
import { PALACE_COMPOUND } from './palace/osm'
import { CIRCLES, CURZON, inPoly, LAWNS, streetKind } from './palace/streets'

// The Palace Quarter: K.R. Circle to the palace's north gate, on the real streets (layout.ts places everything).

/** The portal stands on the Town Hall grounds by Albert Victor Road; you step out facing the north gate. */
export const PALACE_PORTAL = { x: 27.2, z: -2.6, face: 0 }
const PLINTH = 3.4

function surface(x: number, z: number): Surface {
  const k = streetKind(x, z)
  if (k === 'road') return 'asphalt'
  if (k === 'path') return 'kota'
  if (k === 'island') return CIRCLES.some((c) => Math.hypot(x - c.x, z - c.z) < c.island) ? 'grass' : 'kota'
  if (Math.hypot(x - PALACE_PORTAL.x, z - PALACE_PORTAL.z) < PLINTH) return 'kota'
  // the café and the shops have stone floors behind their open fronts
  {
    const [lx, lz] = lotLocal(LOTS.cafe, x, z)
    if (lz < -8 && lz > -11.6 && lx > 9 && lx < 20) return 'kota'
  }
  for (let i = 0; i < SHOPS.length; i++) {
    const [lx, lz] = lotLocal(LOTS.shops[i], x, z)
    if (lz < -8 && lz > -11.6 && Math.abs(lx - SHOPS[i].x) < 3) return 'kota'
  }
  {
    const [lx, lz] = lotLocal(LOTS.labs, x, z)
    if (lx > -20 && lx < -10 && lz > 10.9 && lz < 13.1) return 'kota'
  }
  if (inPoly(x, z, CURZON)) {
    const [lx, lz] = lotLocal(LOTS.park, x, z)
    if (lx > PARK.x0 && lx < PARK.x1 && lz > PARK.z0 && lz < PARK.z1) {
      const loop = Math.abs(Math.max(Math.abs(lx - 20), Math.abs(lz - 20)) - 7) < 0.85
      const entry = (Math.abs(lx - 10.6) < 0.8 && lz < 13.3) || (Math.abs(lz - 13) < 0.8 && lx < 13)
      return loop || entry ? 'pavers' : 'grass'
    }
  }
  if (LAWNS.some((l) => inPoly(x, z, l.poly))) return 'grass'
  if (inPoly(x, z, PALACE_COMPOUND)) return 'grass'
  return 'pavers'
}

/** The portal ring's two side pillars block; walk through the middle. */
export function portalColliders(px: number, pz: number, face: number): AABB[] {
  const ax = Math.abs(Math.sin(face)) > 0.5 // ring faces ±X → pillars spread along Z
  const out: AABB[] = []
  for (const s of [-1, 1]) {
    const cx = px + (ax ? 0 : s * 2.45)
    const cz = pz + (ax ? s * 2.45 : 0)
    out.push({ min: [cx - 0.5, 0, cz - 0.5], max: [cx + 0.5, 6, cz + 0.5] })
  }
  return out
}

const cafe = (x: number, z: number) => lotPoint(LOTS.cafe, x, z)
const cafeFace = LOTS.cafe.to.rot - LOTS.cafe.from.rot

registerDistrict({
  id: 'palace',
  colliders: [...colliders, ...portalColliders(PALACE_PORTAL.x, PALACE_PORTAL.z, PALACE_PORTAL.face)],
  ground: (x, z) => (streetKind(x, z) === 'road' ? 0 : BASE) + (Math.hypot(x - PALACE_PORTAL.x, z - PALACE_PORTAL.z) < PLINTH ? 0.1 : 0),
  surface,
  landmarks: [{ x: PALACE_PORTAL.x, z: PALACE_PORTAL.z, r: 5, label: 'PORTAL PLAZA' }, ...coworkLandmarks('palace'), ...LANDMARKS],
  area: 'DEVARAJA MOHALLA',
  // across Albert Victor Road from the north gate, the palace beyond it
  spawn: { x: 30.2, z: 3.4, face: 0.1 },
  portal: PALACE_PORTAL,
  // far enough out that the follow camera sits in front of the portal, not inside it
  arrival: { x: 27.6, z: 3.6, face: 0.15 },
  spots: SPOTS,
  breaks: [
    ...[11, 14.5, 18].map((x) => {
      const [bx, bz] = cafe(x, -5.85)
      return { x: bx, z: bz, face: Math.PI + cafeFace }
    }),
    ...[...SPOTS.darshini.slots, ...SPOTS.coconut.slots].map(([x, z, face]) => ({ x, z, face })),
  ],
  trees: TREES.map((t) => ({ x: t.x, z: t.z })),
  radio: (() => {
    const [x, z] = cafe(14.5, -10.5)
    return [x, 2.4, z] as [number, number, number]
  })(),
  // looks down the gate walk, so the title screen has Amba Vilas beyond the north gate
  orbit: [30, 9, 12],
})
