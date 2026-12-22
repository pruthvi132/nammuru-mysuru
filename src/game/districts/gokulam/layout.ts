import { C } from '@/lib/palette'
import { BASE, type AABB, type BuildingSpec, type ShopSpec, type TreeSpec } from '../../layout'
import { portalColliders } from '../palace'
import { collegeColliders } from '../../layout'
import type { CollegeSpec } from '../../world/mysuru/College'
import type { SignSpec } from '../../textures'
import { coworksIn, footprint as cwFootprint } from '../../coworking'
import { LOGOS } from '../../logos'

// Gokulam 3rd Stage, Mysuru — the café, yoga and indie builder district.
// Calmer and greener than the Palace Quarter: a wide avenue (Gokulam Main Road) with a planted
// median, a tree-lined sector road, co-working, specialty coffee, and a mural.
//
//   North (−Z): bungalows · sector road (19th Cross) · print shop row
//   27th Main runs along X — two carriageways + median
//   South (+Z): Brew Lab · Ship Club · PORTAL PLAZA · mural wall + Sector 2 park

export const MAIN = 8.5 // outer kerb of 27th Main (|z|)
export const MEDIAN = 1.2 // median half-width
export const MEDIAN_GAP = 6.5 // the junction opening in the median (|x|)
export const SIDE = 5.5 // sector road half-width (along Z, north only)
/** The cross street off 4th Cross, west, behind the bungalows: Vijayanagar's and Hebbal's co-working stand on it. */
export const XROAD = { z0: -26.9, z1: -23 }

export const GOKULAM_PORTAL = { x: 3, z: 19, face: Math.PI } // faces the avenue

export const BREW_LAB = { x: -34, z: 12.5, w: 12, d: 9 }
export const SHIP_CLUB = { x: -16, z: 13, w: 16, d: 12 }
export const MURAL = { x0: 14, x1: 41, z: 12.4, gate: [26, 29] as const }
export const SECTOR_PARK = { x0: 14, x1: 41, z0: 12.4, z1: 34 }

export const GOKULAM_SHOPS: ShopSpec[] = [
  {
    x: 14,
    floors: 2,
    wall: C.WALL_MINT,
    sign: { title: 'XEROX & PRINTS', kn: 'ಜೆರಾಕ್ಸ್ ಮತ್ತು ಪ್ರಿಂಟ್ಸ್', sub: 'STICKERS · POSTERS · SPIRAL BINDING', bg: C.BMTC_BLUE, fg: '#FFF6E5' },
    shutter: 'open',
    goods: [C.WALL_WHITE, C.WALL_POWDER, C.KERB_YELLOW, C.WALL_PINK],
    balcony: true,
    seed: 201,
  },
  {
    x: 20,
    floors: 2,
    wall: C.WALL_BUTTER,
    sign: { title: 'SRI DURGA BHAVAN', kn: 'ಶ್ರೀ ದುರ್ಗಾ ಭವನ', sub: 'DOSE · IDLI VADA · BANANA BUNS', bg: C.SIGN_RED, fg: C.WALL_BUTTER },
    shutter: 'open',
    goods: [C.WALL_BUTTER, '#C98A3A', C.WALL_WHITE, C.AUTO_GREEN],
    balcony: false,
    seed: 202,
  },
  {
    x: 26,
    floors: 3,
    wall: C.WALL_POWDER,
    sign: { title: 'ELANEERU & JUICE', kn: 'ಎಳನೀರು', sub: 'TENDER COCONUT · SUGARCANE · MOSAMBI', bg: C.AUTO_GREEN, fg: '#FFF6E5' },
    shutter: 'half',
    goods: [C.AUTO_GREEN, C.FLAME, C.KERB_YELLOW, C.WALL_PINK],
    balcony: true,
    seed: 203,
  },
]
export const GOKULAM_SHOP_Z = -15

/** A street sign at the east end of the avenue's north footpath, for Kalidasa Road in VV Mohalla next door: [x, z]. */
export const KALIDASA_POST: [number, number] = [43.5, -10.2]

const H = Math.PI / 2
export type Bungalow = BuildingSpec & { gate: number; hostel?: SignSpec }
/** Independent houses — Gokulam's signature: two-storey homes behind gates, many let to yoga students.
 *  Gokulam's backpacker hostels are houses like these, so two real ones stand in on the north side
 *  (the walk guide says where each really is). */
export const BUNGALOWS: Bungalow[] = [
  {
    x: -36, z: -18, rot: 0, w: 11, d: 9, floors: 2, wall: C.WALL_POWDER, accent: C.TERRACOTTA, tanks: 1, balconies: 'all', seed: 301, gate: -33,
    hostel: { title: 'ZOSTEL MYSORE', sub: 'BACKPACKER HOSTEL · DORMS · ROOFTOP', bg: C.FLAME, fg: '#FFF6E5' },
  },
  {
    x: -21.5, z: -18, rot: 0, w: 11, d: 9, floors: 3, wall: '#E9D8B4', accent: C.SILK_MAROON, tanks: 1, balconies: 'alt', seed: 302, gate: -18.5,
    hostel: { title: 'PALACE HOSTEL', sub: 'PALACE HOSTEL · DORMS · YOGA ROOM · TERRACE', bg: '#2B2F45', fg: C.WALL_BUTTER, logo: LOGOS.borrbo },
  },
  {
    x: -15, z: -32, rot: H, w: 10, d: 9, floors: 2, wall: C.WALL_BUTTER, accent: C.TERRACOTTA, tanks: 1, balconies: 'all', seed: 303, gate: -29,
    hostel: { title: 'ROAMBAY GOKULAM', sub: 'GOKULAM · BACKPACKER HOSTEL · DORMS', bg: '#7A2E2A', fg: '#F4E3B0', logo: LOGOS.roambay },
  },
  {
    x: 36, z: -18, rot: 0, w: 11, d: 9, floors: 3, wall: C.WALL_MINT, accent: '#2F6B4F', tanks: 1, balconies: 'alt', seed: 304, gate: 38.5,
    hostel: { title: 'BEEDU', kn: 'ಬೀಡು', sub: 'BACKPACKERS HOSTEL', bg: '#2F6B4F', fg: '#FFF6E5' },
  },
]

/** Where a front-facing bungalow's compound wall (and its gate) stands. */
export const gateLine = (b: Bungalow) => b.z + b.d / 2 + 2.4
/** The middle of a bungalow's gate, whichever way the house faces: [x, z]. */
export const gateAt = (b: Bungalow): [number, number] => (b.rot === 0 ? [b.gate, gateLine(b)] : [b.x + b.d / 2 + 2.4, b.gate])
export const ZOSTEL = BUNGALOWS[0]
export const BORRBO = BUNGALOWS[1]
export const ROAMBAY_GK = BUNGALOWS[2]
export const BEEDU = BUNGALOWS[3]
/** Rental bikes on the footpath outside each hostel gate, nose to the wall: [x, z, colour]. */
export const HOSTEL_BIKES: [number, number, string][] = [
  [ZOSTEL.gate - 2.4, gateLine(ZOSTEL) + 0.95, '#2E6FA3'],
  [ZOSTEL.gate - 3.1, gateLine(ZOSTEL) + 0.95, C.FLAME],
  [BORRBO.gate - 2.4, gateLine(BORRBO) + 0.95, '#2F6B4F'],
]

/** Blocks that frame the streets — not hero buildings. */
export const GOKULAM_FILLERS: BuildingSpec[] = [
  { x: -34, z: 30, rot: Math.PI, w: 12, d: 11, floors: 3, wall: C.WALL_BUTTER, accent: C.TERRACOTTA, seed: 314 },
  { x: -16, z: 33, rot: Math.PI, w: 12, d: 10, floors: 4, wall: C.WALL_POWDER, stilt: true, seed: 315 },
  { x: 15, z: -45, rot: -H, w: 10, d: 9, floors: 3, wall: C.WALL_BUTTER, seed: 313 },
]
/** Trippr: the block at the far end of 4th Cross, with its name on the roof (really in Hebbal, north of Gokulam). */
export const TRIPPR = GOKULAM_FILLERS.find((b) => b.seed === 313)!
/** Trippr's board on the footpath by its door, between the avenue trees: [x, z]. */
export const TRIPPR_BOARD: [number, number] = [TRIPPR.x - TRIPPR.d / 2 - 0.9, -40.2]

/** VVCE on 4th Cross (it really is in Gokulam 3rd Stage); NIE across the main road, behind the portal plaza. */
export const GOKULAM_COLLEGES: CollegeSpec[] = [
  {
    id: 'vvce', x: 15, z: -32, rot: -H, w: 12, d: 11, floors: 4, style: 'modern', wall: '#E4DFD5', accent: C.SILK_MAROON,
    sign: { title: 'VIDYAVARDHAKA COLLEGE OF ENGINEERING', kn: 'ವಿದ್ಯಾವರ್ಧಕ ಎಂಜಿನಿಯರಿಂಗ್ ಕಾಲೇಜು', sub: 'VVCE · GOKULAM 3RD STAGE', bg: C.SILK_MAROON, fg: '#FFF6E5', logo: LOGOS.vvce },
    board: { lx: 4.4, bz: 2.0, w: 4.2 },
  },
  {
    id: 'nie', x: 2, z: 36, rot: Math.PI, w: 12, d: 10, floors: 3, style: 'modern', wall: '#E6E0D2', accent: C.OCHRE,
    sign: { title: 'NIE', kn: 'ಎನ್‌ಐಇ', sub: 'THE NATIONAL INSTITUTE OF ENGINEERING', bg: '#1C1F2B', fg: C.TURMERIC, logo: LOGOS.nie },
    board: { lx: 4.2, bz: 2.0, w: 3.4 },
  },
]

// Rain trees line the sector road and 27th Main; gulmohars in the median.
export const GOKULAM_TREES: TreeSpec[] = [
  ...[-15, -25, -36, -44].flatMap((z, i) => [
    { x: -7.6, z: z === -25 ? -20.4 : z, s: 1.05, seed: 401 + i, kind: 'rain' as const },
    { x: 7.6, z, s: 1.0, seed: 411 + i, kind: 'rain' as const },
  ]),
  // (none in front of the mural — it's meant to be seen)
  ...[-42, -28, 11, 44].map((x, i) => ({ x, z: 10, s: 0.95, seed: 421 + i, kind: 'rain' as const })),
  ...[-38, -24, -12, 12, 24, 38].map((x, i) => ({ x, z: 0, s: 0.62, seed: 431 + i, kind: 'gulmohar' as const })),
  { x: 22, z: 26, s: 1.3, seed: 441, kind: 'rain' },
  { x: 34, z: 20, s: 1.1, seed: 442, kind: 'rain' },
  { x: 33, z: 30, s: 0.85, seed: 443, kind: 'gulmohar' },
]

export function gokulamGround(x: number, z: number) {
  if (Math.abs(z) < MEDIAN && Math.abs(x) > MEDIAN_GAP) return BASE + 0.05 // median planter
  if (Math.abs(z) < MAIN) return 0
  if (z < -MAIN && Math.abs(x) < SIDE) return 0
  if (x < -SIDE && z > XROAD.z0 && z < XROAD.z1) return 0
  return BASE
}

// --- colliders ---------------------------------------------------------------

export const gokulamColliders: AABB[] = []
const box = (x0: number, x1: number, z0: number, z1: number, y0 = 0, y1 = 30) =>
  gokulamColliders.push({ min: [Math.min(x0, x1), y0, Math.min(z0, z1)], max: [Math.max(x0, x1), y1, Math.max(z0, z1)] })
function footprint(cx: number, cz: number, w: number, d: number, rot: number) {
  const swap = Math.abs(Math.sin(rot)) > 0.5
  const hx = (swap ? d : w) / 2
  const hz = (swap ? w : d) / 2
  box(cx - hx, cx + hx, cz - hz, cz + hz)
}

// Brew Lab: building + the terrace tables
box(BREW_LAB.x - BREW_LAB.w / 2, BREW_LAB.x + BREW_LAB.w / 2, BREW_LAB.z, BREW_LAB.z + BREW_LAB.d)
for (const tx of [-38, -34, -30]) box(tx - 0.45, tx + 0.45, 10.2 - 0.45, 10.2 + 0.45, 0, 2.6)
// Ship Club: building + deck planters
box(SHIP_CLUB.x - SHIP_CLUB.w / 2, SHIP_CLUB.x + SHIP_CLUB.w / 2, SHIP_CLUB.z, SHIP_CLUB.z + SHIP_CLUB.d)
for (const px of [-22.5, -9.5]) box(px - 0.5, px + 0.5, 10.6, 11.6, 0, 1)
// mural wall (gate gap) + park railings
box(MURAL.x0, MURAL.gate[0], MURAL.z - 0.2, MURAL.z + 0.2, 0, 3)
box(MURAL.gate[1], MURAL.x1, MURAL.z - 0.2, MURAL.z + 0.2, 0, 3)
box(SECTOR_PARK.x0 - 0.15, SECTOR_PARK.x0 + 0.15, SECTOR_PARK.z0, SECTOR_PARK.z1, 0, 1.4)
box(SECTOR_PARK.x1 - 0.15, SECTOR_PARK.x1 + 0.15, SECTOR_PARK.z0, SECTOR_PARK.z1, 0, 1.4)
box(SECTOR_PARK.x0, SECTOR_PARK.x1, SECTOR_PARK.z1 - 0.15, SECTOR_PARK.z1 + 0.15, 0, 1.4)
for (const [x, z, r] of [
  [19, 18, 0],
  [36, 26, 1],
  [24, 31, 0],
] as const)
  r ? box(x - 0.35, x + 0.35, z - 1.1, z + 1.1, 0, 0.8) : box(x - 1.1, x + 1.1, z - 0.35, z + 0.35, 0, 0.8)
// shops
for (const s of GOKULAM_SHOPS) {
  box(s.x - 3, s.x + 3, GOKULAM_SHOP_Z - 4, GOKULAM_SHOP_Z + 1)
  box(s.x - 3, s.x - 2.4, GOKULAM_SHOP_Z + 1, GOKULAM_SHOP_Z + 4)
  box(s.x + 2.4, s.x + 3, GOKULAM_SHOP_Z + 1, GOKULAM_SHOP_Z + 4)
  box(s.x - 2, s.x + 2, GOKULAM_SHOP_Z + 2.9, GOKULAM_SHOP_Z + 3.6, 0, 1.1)
  box(s.x - 3, s.x + 3, GOKULAM_SHOP_Z - 4, GOKULAM_SHOP_Z + 4, 2.8, 14)
}
/** A side-facing bungalow's compound wall runs a metre past the house, but stops at the cross street. */
export const sideWallEnd = (b: Bungalow) => Math.min(b.z + b.w / 2 + 1, XROAD.z0 - 0.2)
// bungalows + their compound walls (gate gap 2.6m)
for (const b of BUNGALOWS) {
  footprint(b.x, b.z, b.w, b.d, b.rot)
  if (b.rot === 0) {
    const zf = b.z + b.d / 2 + 2.4
    box(b.x - b.w / 2 - 1, b.gate - 1.3, zf - 0.15, zf + 0.15, 0, 1.6)
    box(b.gate + 1.3, b.x + b.w / 2 + 1, zf - 0.15, zf + 0.15, 0, 1.6)
  } else {
    const xf = b.x + b.d / 2 + 2.4
    box(xf - 0.15, xf + 0.15, b.z - b.w / 2 - 1, b.gate - 1.3, 0, 1.6)
    box(xf - 0.15, xf + 0.15, b.gate + 1.3, sideWallEnd(b), 0, 1.6)
  }
}
for (const b of GOKULAM_FILLERS) footprint(b.x, b.z, b.w, b.d, b.rot)
for (const s of [-1, 1]) box(KALIDASA_POST[0] + s * 1.75 - 0.1, KALIDASA_POST[0] + s * 1.75 + 0.1, KALIDASA_POST[1] - 0.15, KALIDASA_POST[1] + 0.05, 0, 2.4)
for (const [x, z] of HOSTEL_BIKES) box(x - 0.3, x + 0.3, z - 0.85, z + 0.85, 0, 1.2)
for (const dz of [-1.35, 1.35]) box(TRIPPR_BOARD[0] - 0.1, TRIPPR_BOARD[0] + 0.1, TRIPPR_BOARD[1] + dz - 0.1, TRIPPR_BOARD[1] + dz + 0.1, 0, 2.6)
for (const c of GOKULAM_COLLEGES) collegeColliders(gokulamColliders, c)
box(-11.8, -10.8, 11.95, 12.95, 0, 1.2) // the yoga-mat basket
for (const t of GOKULAM_TREES) {
  const r = t.kind === 'gulmohar' ? 0.3 : 0.45 * t.s
  box(t.x - r, t.x + r, t.z - r, t.z + r, 0, 4)
}
// the median planter is a low step — walk over it anywhere outside the junction
gokulamColliders.push(...portalColliders(GOKULAM_PORTAL.x, GOKULAM_PORTAL.z, GOKULAM_PORTAL.face))
// co-working: MyOfficeSpace on the corner of the avenue and 4th Cross, Mikro Grafeio on 4th Cross, the rest on the
// cross street
for (const c of coworksIn('gokulam')) {
  const [x0, x1, z0, z1] = cwFootprint(c)
  box(x0, x1, z0, z1)
}
// the road-name sign on the corner of the avenue and 4th Cross (one post, a blade for each road)
export const CORNER_POST = { x: -6.5, z: -9.7 }
box(CORNER_POST.x - 0.15, CORNER_POST.x + 0.15, CORNER_POST.z - 0.15, CORNER_POST.z + 0.15, 0, 3.2)
// the cross street's sign, on the 4th Cross footpath
export const XROAD_POST = { x: -6.7, z: -29.6 }
for (const s of [-1, 1]) box(XROAD_POST.x - 0.15, XROAD_POST.x + 0.15, XROAD_POST.z + s * 1.3 - 0.15, XROAD_POST.z + s * 1.3 + 0.15, 0, 2.6)
