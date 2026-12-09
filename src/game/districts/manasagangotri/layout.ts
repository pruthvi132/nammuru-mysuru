import { C } from '@/lib/palette'
import { BASE, collegeColliders, type AABB, type TreeSpec } from '../../layout'
import { portalColliders } from '../palace'
import type { CollegeSpec } from '../../world/mysuru/College'
import { coworksIn, footprint } from '../../coworking'
import { LOGOS } from '../../logos'

// Manasagangotri, Mysuru — the University of Mysore's campus, on the shore of Kukkarahalli Lake.
//
//   North (−Z): the lake bund — a stone-benched walkway, the water, an island of trees, storks
//   University Road runs along X (z = 0)
//   South (+Z): the campus gate and drive (x = 0) up to Crawford Hall · SJCE east · AIISH west · canteen

export const ROAD = 4.5 // University Road half-width
export const DRIVE = 3.2 // campus drive half-width (south only)
export const BUND = { z0: -12.4, z1: -7.2 } // the walkway along the lake (between the railing and the road verge)
export const SHORE = -12.9 // water begins here
export const GATE_Z = 9.5 // the campus gate arch, over the drive

export const MG_PORTAL = { x: -16, z: 10, face: Math.PI }

const H = Math.PI / 2

export const MG_COLLEGES: CollegeSpec[] = [
  {
    id: 'crawford', x: 0, z: 31, rot: Math.PI, w: 24, d: 12, floors: 2, style: 'classical', wall: '#F1ECE2', trim: '#FBF8F1',
    sign: { title: 'UNIVERSITY OF MYSORE', kn: 'ಮೈಸೂರು ವಿಶ್ವವಿದ್ಯಾನಿಲಯ', sub: 'CRAWFORD HALL · 1916', bg: C.SILK_MAROON, fg: C.SILK_GOLD },
    board: { lx: -8, w: 4 },
  },
  {
    id: 'sjce', x: 26, z: 15, rot: Math.PI, w: 13, d: 10, floors: 3, style: 'modern', wall: '#DCD6CB', accent: '#2F5D7A',
    sign: { title: 'SJCE', kn: 'ಎಸ್‌ಜೆಸಿಇ', sub: 'JSS SCIENCE & TECHNOLOGY UNIVERSITY', bg: '#2F5D7A', fg: '#FFF6E5', logo: LOGOS.jss },
    board: { lx: -4.4, bz: 2.0, w: 3.6 },
  },
  {
    id: 'aiish', x: -34, z: 16, rot: Math.PI, w: 12, d: 10, floors: 2, style: 'modern', wall: '#E8E2D4', accent: '#1F8A70',
    sign: { title: 'AIISH', kn: 'ಅಖಿಲ ಭಾರತ ವಾಕ್ ಶ್ರವಣ ಸಂಸ್ಥೆ', sub: 'ALL INDIA INSTITUTE OF SPEECH AND HEARING', bg: '#1F8A70', fg: '#FFF6E5', logo: LOGOS.aiish },
    board: { lx: 4.2, bz: 2.0, w: 3.6 },
  },
]

/** The canteen kiosk by the gate, where the campus actually meets. */
export const CANTEEN = { x: 9, z: 9.5, w: 5, d: 3.4 }

/** Leo Vishroam, a small garden hostel (really in Jayalakshmipuram, the neighbourhood beside the campus), at the
 *  east end of University Road past SJCE. wall = its compound wall's line (z); the house faces the road. */
export const LEO = { x: 39.8, w: 10, wall: 7.4, setback: 3.4, depth: 8.5 }

/** The Green Hotel (the Chittaranjan Palace, really on Vinoba Road in Jayalakshmipuram beside the campus), home of the
 *  Malgudi Coffee Shop: a white house behind a garden wall at the west end of University Road, past AIISH. */
export const GREEN = { x: -45.5, w: 10, wall: 7.4, setback: 3.4, depth: 8.5 }

/** Stone benches along the bund, facing the water (x positions). */
export const BENCHES = [-34, -22, -10, 6, 18, 30]

// Trees: rain trees along University Road's verge and the drive; a ring of them on the island.
export const MG_TREES: TreeSpec[] = [
  ...[-40, -28, -16, 12, 24, 36].map((x, i) => ({ x, z: -6.2, s: 1.1, seed: 501 + i, kind: 'rain' as const })),
  ...[14, 22].flatMap((z, i) => [
    { x: -5.6, z, s: 1.0, seed: 511 + i, kind: 'rain' as const },
    { x: 5.6, z, s: 1.0, seed: 515 + i, kind: 'rain' as const },
  ]),
  { x: -14, z: 22, s: 1.3, seed: 521, kind: 'rain' },
  { x: 9.5, z: 44, s: 0.9, seed: 522, kind: 'gulmohar' },
  { x: -24, z: 28, s: 0.85, seed: 523, kind: 'gulmohar' },
]

/** Painted storks wading off the bund and standing on the old posts: [x, z, facing]. */
export const STORKS: [number, number, number][] = [
  [-6, -17, 0.4],
  [-3.5, -19.5, 2.1],
  [12, -16, -0.6],
  [22, -21, 1.2],
  [-26, -18.5, 2.8],
]

/** A side street south off University Road past SJCE (x0..x1, up to z1), which turns east along the co-working row
 *  (z0..z1, from x0 on); its footpath runs in front of the buildings up to walk. Saraswathipuram is next door. */
export const SIDE_ST = { x0: 12.6, x1: 18.4, z1: 21 }
export const ROW_ST = { x0: 12.6, z0: 21, z1: 25, walk: 26.5 }
export const onSideStreets = (x: number, z: number) =>
  (x > SIDE_ST.x0 && x < SIDE_ST.x1 && z > ROAD && z <= SIDE_ST.z1) || (x > ROW_ST.x0 && z > ROW_ST.z0 && z < ROW_ST.z1)

export function mgGround(x: number, z: number) {
  if (Math.abs(z) < ROAD) return 0
  if (onSideStreets(x, z)) return 0
  if (z > ROAD && Math.abs(x) < DRIVE) return 0
  return BASE
}

// --- colliders ---------------------------------------------------------------

export const mgColliders: AABB[] = []
const box = (x0: number, x1: number, z0: number, z1: number, y0 = 0, y1 = 30) =>
  mgColliders.push({ min: [Math.min(x0, x1), y0, Math.min(z0, z1)], max: [Math.max(x0, x1), y1, Math.max(z0, z1)] })

box(-200, 200, -300, SHORE - 0.1, 0, 4) // the lake: walk the bund, not the water
box(-200, 200, SHORE - 0.15, SHORE + 0.15, 0, 1.2) // the railing
for (const c of MG_COLLEGES) collegeColliders(mgColliders, c)
// the gate's two pillars, either side of the drive
for (const s of [-1, 1]) box(s * DRIVE + s * 0.2, s * DRIVE + s * 1.4, GATE_Z - 0.6, GATE_Z + 0.6)
box(CANTEEN.x - CANTEEN.w / 2, CANTEEN.x + CANTEEN.w / 2, CANTEEN.z, CANTEEN.z + CANTEEN.d)
for (const x of BENCHES) box(x - 1.1, x + 1.1, -11.6, -11.0, 0, 0.6)
for (const t of MG_TREES) {
  const r = t.kind === 'gulmohar' ? 0.3 : 0.45 * t.s
  box(t.x - r, t.x + r, t.z - r, t.z + r, 0, 4)
}
// Leo Vishroam: its compound wall (gate gap 2.2 m) and the house
box(LEO.x - LEO.w / 2, LEO.x - 1.1, LEO.wall - 0.15, LEO.wall + 0.15, 0, 1.7)
box(LEO.x + 1.1, LEO.x + LEO.w / 2, LEO.wall - 0.15, LEO.wall + 0.15, 0, 1.7)
box(LEO.x - LEO.w / 2, LEO.x + LEO.w / 2, LEO.wall + LEO.setback, LEO.wall + LEO.setback + LEO.depth)
box(LEO.x - LEO.w / 2 - 0.15, LEO.x - LEO.w / 2 + 0.15, LEO.wall, LEO.wall + LEO.setback, 0, 1.7)
box(LEO.x + LEO.w / 2 - 0.15, LEO.x + LEO.w / 2 + 0.15, LEO.wall, LEO.wall + LEO.setback, 0, 1.7)
// the Green Hotel: the same garden-house shape as Leo's
for (const g of [GREEN]) {
  box(g.x - g.w / 2, g.x - 1.1, g.wall - 0.15, g.wall + 0.15, 0, 1.7)
  box(g.x + 1.1, g.x + g.w / 2, g.wall - 0.15, g.wall + 0.15, 0, 1.7)
  box(g.x - g.w / 2, g.x + g.w / 2, g.wall + g.setback, g.wall + g.setback + g.depth)
  box(g.x - g.w / 2 - 0.15, g.x - g.w / 2 + 0.15, g.wall, g.wall + g.setback, 0, 1.7)
  box(g.x + g.w / 2 - 0.15, g.x + g.w / 2 + 0.15, g.wall, g.wall + g.setback, 0, 1.7)
}
mgColliders.push(...portalColliders(MG_PORTAL.x, MG_PORTAL.z, MG_PORTAL.face))
for (const c of coworksIn('manasagangotri')) {
  const [x0, x1, z0, z1] = footprint(c)
  box(x0, x1, z0, z1)
}
// the side street's sign post, on the University Road footpath
export const SIDE_POST = { x: 21.2, z: 7.2 }
for (const s of [-1, 1]) box(SIDE_POST.x + s * 1.45 - 0.15, SIDE_POST.x + s * 1.45 + 0.15, SIDE_POST.z - 0.15, SIDE_POST.z + 0.15, 0, 2.6)
void H
