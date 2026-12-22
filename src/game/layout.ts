import { C } from '@/lib/palette'
import { COWORKS } from './coworking'
import type { SignSpec } from './textures'
import type { CollegeSpec } from './world/mysuru/College'
import { turnedBox, type AABB } from './boxes'
import { lotBox, lotPoint, lotRot, type Lot } from './districts/palace/lots'
import { BASTIONS, CIRCLES, DG_ISLAND, FORT_RUNS, GATE_WALK, kerb, NORTH_GATE, street, streetKind, STREETS } from './districts/palace/streets'

// Mysuru, the Palace Quarter: K.R. Circle, Albert Victor Road and the palace's north gate, on their real streets
// (districts/palace/streets.ts, traced from OpenStreetMap). North = −Z, east = +X.
//
// The café, the shops, the residency, Chandana Labs and the park were first built around a made-up crossroads; they're
// still described in that old frame here (their components didn't change) and LOTS moves each one onto its real kerb.
// Everything else is placed straight onto the real streets.

export const ROAD = 5.25 // the old crossroads' road half-width (other districts still use it)
export const BASE = 0.15 // sidewalk / lot height
export { BOUNDS } from '@shared/net/config'
export const FH = 3.2 // floor height

export { turnedBox, obbLocal, type AABB } from './boxes'
export const colliders: AABB[] = []

function box(out: AABB[], x0: number, x1: number, z0: number, z1: number, y0 = 0, y1 = 30) {
  out.push({ min: [Math.min(x0, x1), y0, Math.min(z0, z1)], max: [Math.max(x0, x1), y1, Math.max(z0, z1)] })
}
const H = Math.PI / 2

// ---------------------------------------------------------------------------
// The old-frame scenes (positions as first built; LOTS puts them on the real streets)
// ---------------------------------------------------------------------------

export const CAFE = { x: 14.5, z: -12.5, rot: 0, w: 11, d: 9 }

export type ShopSpec = {
  x: number
  floors: number
  wall: string
  sign: SignSpec
  shutter: 'open' | 'half' | 'closed'
  goods: string[]
  balcony: boolean
  seed: number
}
export const SHOP_Z = -12
export const SHOPS: ShopSpec[] = [
  {
    x: 24,
    floors: 2,
    wall: C.WALL_POWDER,
    sign: { title: "IYENGAR'S BAKERY", kn: 'ಅಯ್ಯಂಗಾರ್ ಬೇಕರಿ', sub: 'KHARA BUN · DIL PASAND · CAKES', bg: C.KERB_YELLOW, fg: C.SIGN_RED },
    shutter: 'open',
    goods: [C.WALL_BUTTER, '#C98A3A', C.WALL_PINK, C.WALL_WHITE],
    balcony: true,
    seed: 101,
  },
  {
    x: 30,
    floors: 2,
    wall: C.HERITAGE_CREAM,
    sign: { title: 'MYSORE SILK HOUSE', kn: 'ಮೈಸೂರು ರೇಷ್ಮೆ', sub: 'PURE SILK SAREES · ZARI BORDERS', bg: C.SILK_MAROON, fg: C.SILK_GOLD },
    shutter: 'open',
    goods: [C.SILK_MAROON, C.SILK_GOLD, C.AUTO_GREEN, C.WALL_PINK],
    balcony: false,
    seed: 102,
  },
  {
    x: 36,
    floors: 3,
    wall: C.WALL_MINT,
    sign: { title: 'GANDHADA ANGADI', kn: 'ಗಂಧದ ಅಂಗಡಿ', sub: 'SANDALWOOD · AGARBATTI · ROSEWOOD INLAY', bg: C.SANDAL, fg: '#3A2A1C' },
    shutter: 'half',
    goods: [C.SANDAL, C.WOOD, C.KERB_YELLOW, C.WALL_WHITE],
    balcony: true,
    seed: 103,
  },
  {
    x: 42,
    floors: 2,
    wall: C.WALL_BUTTER,
    sign: { title: 'MYSORE PAK STORES', kn: 'ಮೈಸೂರು ಪಾಕ್', sub: 'GHEE MYSORE PAK · NIPPATTU · CHIROTI', bg: C.TURMERIC, fg: C.SIGN_RED },
    shutter: 'open',
    goods: [C.TURMERIC, C.OCHRE, C.WALL_BUTTER, C.SIGN_RED],
    balcony: false,
    seed: 104,
  },
]

export type BuildingSpec = {
  x: number
  z: number
  rot: number
  w: number
  d: number
  floors: number
  wall: string
  trim?: string
  accent?: string
  stilt?: boolean
  balconies?: 'alt' | 'all' | 'none'
  tanks?: number
  mumty?: boolean
  seed: number
}

export const APARTMENT: BuildingSpec = {
  x: -16.5,
  z: -16,
  rot: 0,
  w: 14,
  d: 12,
  floors: 4,
  wall: C.HERITAGE_CREAM,
  trim: C.WALL_WHITE,
  accent: C.TERRACOTTA,
  stilt: true,
  balconies: 'alt',
  tanks: 3,
  seed: 7,
}

export const STARTUP = { x: -15, z: 15, rot: Math.PI }

export const PARK = { x0: 8.6, x1: 32, z0: 8.6, z1: 32, gate: [8.6, 12] as const }

/** Old crossroads kerb point and facing for each scene, and where it stands now. */
const OLD_KERB = -5.25
export const LOTS = {
  // Indra Café's Paras really is on Sayyaji Rao Road, just north of the lane to Hanumantha Rao Street
  cafe: { from: { x: 14.5, z: OLD_KERB, rot: 0 }, to: kerb('srr-n', 2, 0.3, 'L') } as Lot,
  shops: [
    { from: { x: 24, z: OLD_KERB, rot: 0 }, to: kerb('srr-n', 2, 0.672, 'L') },
    { from: { x: 30, z: OLD_KERB, rot: 0 }, to: kerb('srr-n', 2, 0.802, 'L') },
    { from: { x: 36, z: OLD_KERB, rot: 0 }, to: kerb('avr-w', 0, 0.1, 'L') },
    { from: { x: 42, z: OLD_KERB, rot: 0 }, to: kerb('avr-w', 0, 0.21, 'L') },
  ] as Lot[],
  residency: { from: { x: -16.125, z: OLD_KERB, rot: 0 }, to: kerb('avr-w', 0, 0.41, 'L') } as Lot,
  labs: { from: { x: -16.125, z: -OLD_KERB, rot: Math.PI }, to: kerb('avr-w', 0, 0.71, 'L') } as Lot,
  // Curzon Park, between Albert Victor Road and the fort wall (railings and paths a touch smaller to fit)
  park: { from: { x: 20.3, z: 20.3, rot: 0 }, to: { x: 6.0, z: 22.6, rot: -0.182 }, scale: 0.88 } as Lot,
}

// old-frame colliders, then moved
const old: { lot: Lot; boxes: AABB[] }[] = []
{
  const b: AABB[] = []
  box(b, 9, 20, -17, -11.5)
  box(b, 9, 9.4, -11.5, -8)
  box(b, 19.6, 20, -11.5, -8)
  box(b, 14.25, 14.75, -8.55, -8.05)
  box(b, 11.5, 17.5, -11.3, -10.5, 0, 1.2)
  box(b, 9, 20, -17, -8, 4.1, 9)
  for (const x of [11, 14.5, 18]) box(b, x - 0.35, x + 0.35, -6.85, -6.15, 0, 1.2)
  old.push({ lot: LOTS.cafe, boxes: b })
}
SHOPS.forEach((s, i) => {
  const b: AABB[] = []
  box(b, s.x - 3, s.x + 3, -16, -11)
  box(b, s.x - 3, s.x - 2.4, -11, -8)
  box(b, s.x + 2.4, s.x + 3, -11, -8)
  box(b, s.x - 2, s.x + 2, -9.1, -8.4, 0, 1.1)
  box(b, s.x - 3, s.x + 3, -16, -8, 2.8, 14)
  old.push({ lot: LOTS.shops[i], boxes: b })
})
{
  const b: AABB[] = []
  box(b, APARTMENT.x - APARTMENT.w / 2, APARTMENT.x + APARTMENT.w / 2, APARTMENT.z - APARTMENT.d / 2, APARTMENT.z + APARTMENT.d / 2)
  box(b, -24, -18.2, -8.55, -8.25, 0, 1.6) // compound wall, gate gap -18.2..-14.8
  box(b, -14.8, -8.25, -8.55, -8.25, 0, 1.6)
  box(b, -8.55, -8.25, -24, -8.25, 0, 1.6)
  old.push({ lot: LOTS.residency, boxes: b })
}
{
  const b: AABB[] = []
  box(b, -20, -10, 13, 19) // startup house body
  box(b, -20, -10, 11, 19, 3.2, 12) // porch roof (camera)
  for (const x of [-18.8, -11.2]) box(b, x - 0.25, x + 0.25, 11, 11.5)
  box(b, -24, -15.3, 8.25, 8.55, 0, 1.6) // compound wall, gate gap -15.3..-12.7
  box(b, -12.7, -8.25, 8.25, 8.55, 0, 1.6)
  box(b, -8.55, -8.25, 8.25, 24, 0, 1.6)
  old.push({ lot: LOTS.labs, boxes: b })
}
{
  const b: AABB[] = []
  box(b, PARK.gate[1], PARK.x1, PARK.z0 - 0.15, PARK.z0 + 0.15, 0, 1.4)
  box(b, PARK.x0 - 0.15, PARK.x0 + 0.15, PARK.z0 + 0.5, PARK.z1, 0, 1.4)
  box(b, PARK.x0, PARK.x1, PARK.z1 - 0.15, PARK.z1 + 0.15, 0, 1.4)
  box(b, PARK.x1 - 0.15, PARK.x1 + 0.15, PARK.z0, PARK.z1, 0, 1.4)
  for (const [x, z, r] of [
    [16, 14.5, 0],
    [25, 20, 1],
    [16, 26, 0],
  ] as const)
    r ? box(b, x - 0.35, x + 0.35, z - 1.1, z + 1.1, 0, 0.8) : box(b, x - 1.1, x + 1.1, z - 0.35, z + 0.35, 0, 0.8)
  box(b, 18.6, 21.4, 18.6, 21.4, 0, 0.6) // the flowerbed in the middle of the loop
  old.push({ lot: LOTS.park, boxes: b })
}
for (const o of old) for (const b of o.boxes) colliders.push(lotBox(o.lot, b))

/** Old-frame point/turn → real street, by the scene it belongs to. */
const moved = (l: Lot, x: number, z: number, rot = 0) => {
  const [nx, nz] = lotPoint(l, x, z)
  return { x: nx, z: nz, rot: lotRot(l, rot) }
}

// ---------------------------------------------------------------------------
// Placed straight onto the real streets
// ---------------------------------------------------------------------------

/** A spot `back` metres behind the kerb, facing the street. */
function behind(id: string, seg: number, t: number, side: 'L' | 'R', back: number) {
  const k = kerb(id, seg, t, side)
  return { x: k.x + k.nx * back, z: k.z + k.nz * back, rot: k.rot, nx: k.nx, nz: k.nz }
}

/** City bus stop: the shelter in front of the City Bus Stand, on Albert Victor Road. */
export const BUS_STOP = (() => {
  const k = behind('avr-w', 0, 0.255, 'R', 1.65)
  return { x: k.x, z: k.z, rot: k.rot }
})()

/** Trin Trin bicycles: the real dock is by the bus stand, at the K.R. Circle corner. */
export const TRIN_TRIN = (() => {
  const k = behind('avr-w', 0, 0.075, 'R', 2.15)
  return { x: k.x, z: k.z, rot: k.rot }
})()

/** Tender coconuts, by the bus stand gate. */
export const COCONUT_CART = (() => {
  const k = behind('avr-w', 0, 0.37, 'R', 1.4)
  return { x: k.x, z: k.z, rot: k.rot + H }
})()

/** Flower & kumkum stall: a corner of Devaraja Market, which is just up Sayyaji Rao Road. */
export const MARKET_STALL = behind('srr-n', 2, 0.905, 'L', 2.15)

/** Tongas wait on Albert Victor Road by New Statue Circle, a short walk from the north gate. */
export const TONGA = (() => {
  const k = kerb('avr-w', 0, 0.86, 'R')
  const out = 1.65
  // parked along the kerb, nose east toward the circle
  return { x: k.x - k.nx * out, z: k.z - k.nz * out, rot: Math.atan2(-k.ux, -k.uz) }
})()

/** Dodda Gadiyara, the Silver Jubilee clock tower, on its island where Ashoka Road forks. */
export const CLOCK_TOWER = { x: DG_ISLAND.x, z: DG_ISLAND.z }

/** The howdah elephant, inside the palace grounds, seen through the north gate. */
export const ELEPHANT = { x: 23.5, z: 43, rot: -0.35 }

/** Bunting strung across Albert Victor Road toward the gate. */
export const BUNTING: [[number, number], [number, number]][] = [0.62, 0.74].map((t) => {
  const a = kerb('avr-w', 0, t, 'L')
  const b = kerb('avr-w', 0, t, 'R')
  return [
    [a.x - a.nx * 0.6, a.z - a.nz * 0.6],
    [b.x - b.nx * 0.6, b.z - b.nz * 0.6],
  ]
})

/** Town Hall (Rangacharlu Memorial Hall), looking south over its grounds to Albert Victor Road. */
export const TOWN_HALL: CollegeSpec = {
  id: 'townhall', x: 4, z: -30, rot: 0, w: 12, d: 9, floors: 2, style: 'classical', wall: C.WALL_WHITE,
  sign: { title: 'TOWN HALL', kn: 'ಪುರಭವನ', sub: 'RANGACHARLU MEMORIAL HALL', bg: C.SILK_MAROON, fg: C.SILK_GOLD },
  board: { lx: 4.6 },
}

/** Where a college front sits on its street: `back` behind the kerb, facing it. */
function frontOn(id: string, seg: number, t: number, side: 'L' | 'R', back: number, d: number) {
  const k = behind(id, seg, t, side, back + d / 2)
  return { x: k.x, z: k.z, rot: k.rot }
}

/**
 * The colleges are really a few streets away (Maharaja's and Maharani's to the west, the medical college and CAVA up
 * to the north); here each stands at the edge of the quarter on the road that leads toward it.
 */
export const COLLEGES: CollegeSpec[] = [
  {
    id: 'maharajas', ...frontOn('srr-s', 0, 0.2, 'R', 2.2, 11), w: 14, d: 11, floors: 2, style: 'classical', wall: C.HERITAGE_CREAM,
    sign: { title: "MAHARAJA'S COLLEGE", kn: 'ಮಹಾರಾಜ ಕಾಲೇಜು', sub: 'UNIVERSITY OF MYSORE', bg: C.SILK_MAROON, fg: C.SILK_GOLD },
    board: { lx: 4.8, bz: 1.4 },
  },
  {
    id: 'mmc', ...frontOn('gandhi-w', 1, 0.56, 'L', 2.4, 11), w: 12, d: 11, floors: 2, style: 'saracenic', wall: C.SANDSTONE, accent: C.PALACE_DOME,
    sign: { title: 'MYSORE MEDICAL COLLEGE', kn: 'ಮೈಸೂರು ವೈದ್ಯಕೀಯ ಕಾಲೇಜು', sub: '& RESEARCH INSTITUTE · 1924', bg: '#2F5D7A', fg: '#FFF6E5' },
    board: { lx: 4.0, w: 4, bz: 1.5 },
  },
  {
    id: 'maharanis', ...frontOn('srr-s', 0, 0.5, 'R', 2.2, 11), w: 12, d: 11, floors: 2, style: 'classical', wall: C.WALL_SALMON,
    sign: { title: "MAHARANI'S COLLEGE", kn: 'ಮಹಾರಾಣಿ ಕಾಲೇಜು', sub: 'ARTS · SCIENCE · COMMERCE', bg: C.SILK_MAROON, fg: C.SILK_GOLD },
    board: { lx: 4.4, bz: 1.4 },
  },
  {
    id: 'cava', ...frontOn('dg-link', 0, 0.55, 'R', 2.4, 11), w: 13, d: 11, floors: 2, style: 'art', wall: C.HERITAGE_CREAM,
    sign: { title: 'CAVA', kn: 'ಚಾಮರಾಜೇಂದ್ರ ದೃಶ್ಯಕಲಾ ಅಕಾಡೆಮಿ', sub: 'ACADEMY OF VISUAL ARTS · 1906', bg: '#22171F', fg: C.TURMERIC },
    board: { lx: -4.8 },
  },
]

/** Everywhere else Mysuru goes to study, on a fingerpost at K.R. Circle. */
export const COLLEGE_SIGNPOST = (() => {
  const c = CIRCLES[0]
  const a = -0.95 // north-east of the circle, on the corner by the shops
  return {
    x: c.x + Math.cos(a) * (c.outer + 1.3),
    z: c.z + Math.sin(a) * (c.outer + 1.3),
    rot: 0,
  boards: [
    'UNIVERSITY OF MYSORE',
    'SJCE · JSS STU',
    'NIE',
    'VVCE · GOKULAM',
    'JSS MEDICAL COLLEGE',
    "ST PHILOMENA'S COLLEGE",
    "YUVARAJA'S COLLEGE",
    'AIISH',
    'SDMIMD',
    'AMRITA MYSURU',
    ].map((title) => ({ title, bg: '#2F6B4F', fg: '#FFF6E5' })),
  }
})()

/** Filling the blocks between (generic Mysuru two- and three-storeys). */
export const FILLERS: BuildingSpec[] = [
  // behind the shops, facing the lane to Hanumantha Rao Street
  { ...frontOn('srr-link', 0, 0.03, 'L', 2.4, 8), w: 9, d: 8, floors: 3, wall: C.WALL_MINT, accent: C.TERRACOTTA, seed: 10 },
  { ...frontOn('gandhi-w', 1, 0.11, 'R', 2.4, 8), w: 8, d: 8, floors: 2, wall: C.HERITAGE_CREAM, accent: C.TERRACOTTA, seed: 6 },
  // west of Sayyaji Rao Road, at the edge of the quarter
  { ...frontOn('srr-n', 2, 0.92, 'R', 2.2, 9), w: 8, d: 9, floors: 3, wall: C.WALL_SALMON, accent: C.WALL_WHITE, seed: 9 },
  { ...frontOn('srr-n', 2, 0.62, 'R', 2.2, 9), w: 9, d: 9, floors: 2, wall: C.WALL_BUTTER, accent: C.TERRACOTTA, seed: 12 },
]


/** City Bus Stand: two platform shelters and the buses waiting at them (inside the stand's real outline). */
export const BUS_BAYS: { kind: 'shelter' | 'bus'; x: number; z: number; w: number; d: number; rot: number; h: number; color?: string }[] = [
  { kind: 'shelter', x: -19.5, z: 13.5, w: 3.2, d: 12, rot: -0.28, h: 4 },
  { kind: 'shelter', x: -13.2, z: 15.2, w: 3.2, d: 9, rot: -0.28, h: 4 },
  { kind: 'bus', x: -22.6, z: 15.5, w: 2.5, d: 10, rot: -0.28, h: 3.2, color: C.SIGN_RED },
  { kind: 'bus', x: -16.4, z: 17.4, w: 2.5, d: 10, rot: -0.28, h: 3.2, color: C.BMTC_BLUE },
  { kind: 'bus', x: -26, z: 22.5, w: 2.5, d: 10, rot: -0.28 + H, h: 3.2, color: C.SIGN_RED },
]
/** A box given in a building's own frame (local +Z = its street front), turned into the world. */
export function localBox(out: AABB[], b: { x: number; z: number; rot: number }, lx0: number, lx1: number, lz0: number, lz1: number, y0 = 0, y1 = 30) {
  const c = Math.cos(b.rot)
  const s = Math.sin(b.rot)
  const lx = (lx0 + lx1) / 2
  const lz = (lz0 + lz1) / 2
  out.push(turnedBox(b.x + c * lx + s * lz, b.z - s * lx + c * lz, Math.abs(lx1 - lx0), Math.abs(lz1 - lz0), b.rot, y0, y1))
}

/** Where a college's name board stands, in its own frame (shared by the board and its colliders). */
export const boardOf = (c: CollegeSpec) => ({ lx: c.board.lx, z: c.d / 2 + (c.board.bz ?? 2.2), w: c.board.w ?? 3.6 })

/** Colliders for a college: its block, and the portico / entrance bay / canopy pillars in front. */
export function collegeColliders(out: AABB[], c: CollegeSpec) {
  const f = c.d / 2
  localBox(out, c, -c.w / 2, c.w / 2, -f, f)
  const b = boardOf(c)
  for (const sx of [-1, 1]) localBox(out, c, b.lx + sx * (b.w / 2 - 0.15) - 0.12, b.lx + sx * (b.w / 2 - 0.15) + 0.12, b.z - 0.2, b.z + 0.08, 0, 3)
  if (c.style === 'modern') for (const sx of [-2, 2]) localBox(out, c, sx - 0.25, sx + 0.25, f + 1.85, f + 2.35, 0, 3.3)
  else if (c.style === 'saracenic') localBox(out, c, -2.1, 2.1, f, f + 1.3)
  else {
    for (const cx of [-2.4, -0.8, 0.8, 2.4]) localBox(out, c, cx - 0.32, cx + 0.32, f + 1.28, f + 1.92)
    if (c.style === 'art') for (const sx of [4.0, 5.3]) localBox(out, c, sx - 0.45, sx + 0.45, f + 0.85, f + 1.75, 0, 2.4)
  }
}

for (const c of COLLEGES) collegeColliders(colliders, c)
collegeColliders(colliders, TOWN_HALL)
box(colliders, COLLEGE_SIGNPOST.x - 0.25, COLLEGE_SIGNPOST.x + 0.25, COLLEGE_SIGNPOST.z - 0.25, COLLEGE_SIGNPOST.z + 0.25, 0, 6)
for (const b of FILLERS) colliders.push(turnedBox(b.x, b.z, b.w, b.d, b.rot))

// the fort wall, its bastions and the north gate's piers
for (const [x0, z0, x1, z1] of FORT_RUNS)
  colliders.push(turnedBox((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), 1.6, Math.atan2(-(z1 - z0), x1 - x0), 0, 6))
for (const [x0, x1, z0, z1] of BASTIONS) box(colliders, x0, x1, z0, z1, 0, 8)
for (const sx of [-1, 1]) {
  const x = NORTH_GATE.x + sx * (NORTH_GATE.open / 2 + 0.8)
  box(colliders, x - 0.8, x + 0.8, NORTH_GATE.z - 1.3, NORTH_GATE.z + 1.3, 0, 8)
}

// SproutBox (really on the fourth floor of the Mall of Mysore, east of here): on Albert Victor Road toward it
for (const c of COWORKS.filter((w) => w.district === 'palace')) colliders.push(turnedBox(c.x, c.z, c.w, c.d, c.rot))

// ---------------------------------------------------------------------------
// Street furniture along the real roads
// ---------------------------------------------------------------------------

const clearOf = (x: number, z: number, r: number) =>
  colliders.every((b) => x < b.min[0] - r || x > b.max[0] + r || z < b.min[2] - r || z > b.max[2] + r) &&
  streetKind(x, z) !== 'road' &&
  Math.abs(x) < 45 &&
  Math.abs(z) < 45

export type TreeSpec = { x: number; z: number; s: number; seed: number; kind: 'rain' | 'gulmohar' }
/** Rain trees along Albert Victor Road and Sayyaji Rao Road (their canopies are the city's shade), a few gulmohars. */
export const TREES: TreeSpec[] = []
{
  let seed = 300
  const along = (id: string, seg: number, side: 'L' | 'R', every: number, back: number, kind: TreeSpec['kind'] = 'rain') => {
    const s = street(id)
    const [ax, az] = s.pts[seg]
    const [bx, bz] = s.pts[seg + 1]
    const l = Math.hypot(bx - ax, bz - az)
    for (let d = every / 2; d < l; d += every) {
      const k = behind(id, seg, d / l, side, back)
      if (!clearOf(k.x, k.z, 1.4)) continue
      if (CIRCLES.some((c) => Math.hypot(k.x - c.x, k.z - c.z) < c.outer + 2.5)) continue
      const t = { x: k.x, z: k.z, s: kind === 'rain' ? 0.85 + ((seed * 37) % 5) * 0.05 : 0.8, seed: seed++, kind }
      TREES.push(t)
      box(colliders, t.x - 0.45 * t.s, t.x + 0.45 * t.s, t.z - 0.45 * t.s, t.z + 0.45 * t.s, 0, 4)
    }
  }
  along('avr-w', 0, 'R', 11, 1.1)
  along('avr-w', 0, 'L', 13, 1.1)
  along('srr-s', 0, 'L', 10, 1.2)
  along('srr-s', 0, 'R', 12, 1.0)
  along('ash-s', 0, 'L', 9, 1.1)
  along('ash-s', 0, 'R', 9, 1.1, 'gulmohar')
  // the Town Hall grounds and the palace grounds
  for (const [x, z, kind] of [
    [27, -22, 'rain'],
    [30, -12, 'rain'],
    [25, -3, 'gulmohar'],
    [-2, -21, 'gulmohar'],
    [8, 41.5, 'rain'],
    [-8, 39.5, 'rain'],
    [42, 31, 'rain'],
  ] as const) {
    if (!clearOf(x, z, 1.4)) continue
    const t = { x, z, s: 1, seed: seed++, kind }
    TREES.push(t)
    box(colliders, x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0, 4)
  }
}

/** Electric poles: [x, z, armDirX, armDirZ], the lamp arm out over the road. */
export const POLE_RUNS: [number, number, number, number][][] = []
{
  const run = (id: string, seg: number, side: 'L' | 'R', every: number, from = 0) => {
    const s = street(id)
    const [ax, az] = s.pts[seg]
    const [bx, bz] = s.pts[seg + 1]
    const l = Math.hypot(bx - ax, bz - az)
    const out: [number, number, number, number][] = []
    for (let d = from + every / 2; d < l; d += every) {
      const k = behind(id, seg, d / l, side, 0.6)
      if (!clearOf(k.x, k.z, 0.9)) continue
      if (CIRCLES.some((c) => Math.hypot(k.x - c.x, k.z - c.z) < c.outer + 1.5)) continue
      out.push([k.x, k.z, k.nx, k.nz])
      box(colliders, k.x - 0.2, k.x + 0.2, k.z - 0.2, k.z + 0.2, 0, 9)
    }
    if (out.length) POLE_RUNS.push(out)
  }
  run('avr-w', 0, 'L', 14, 3)
  run('avr-w', 0, 'R', 14, 9)
  run('srr-n', 2, 'R', 13, 4)
  run('srr-s', 0, 'L', 13, 6)
  run('ash-s', 0, 'L', 12)
  run('hrs', 1, 'R', 10)
}

export const LANDMARKS = [
  { x: TRIN_TRIN.x, z: TRIN_TRIN.z, r: 3.2, label: 'TRIN TRIN' },
  { x: ELEPHANT.x, z: ELEPHANT.z, r: 7, label: 'JAMBOO SAVARI' },
  { x: BUS_STOP.x, z: BUS_STOP.z, r: 4, label: 'CITY BUS STOP' },
  { x: GATE_WALK.x, z: 31, r: 5, label: 'NORTH GATE' },
  ...CIRCLES.map((c) => ({ x: c.x, z: c.z, r: c.outer + 1.5, label: c.name })),
  { x: lotPoint(LOTS.cafe, 14.5, -8)[0], z: lotPoint(LOTS.cafe, 14.5, -8)[1], r: 7.5, label: 'INDRA CAFÉ’S PARAS' },
  { x: DG_ISLAND.x, z: DG_ISLAND.z, r: 6, label: 'DODDA GADIYARA' },
  { x: TOWN_HALL.x, z: TOWN_HALL.z + 9, r: 8, label: 'TOWN HALL' },
  { x: lotPoint(LOTS.park, 20.3, 20.3)[0], z: lotPoint(LOTS.park, 20.3, 20.3)[1], r: 12, label: 'CURZON PARK' },
  { x: lotPoint(LOTS.labs, -15, 11)[0], z: lotPoint(LOTS.labs, -15, 11)[1], r: 9, label: 'CHANDANA LABS' },
  { x: MARKET_STALL.x, z: MARKET_STALL.z, r: 4, label: 'FLOWER & KUMKUM STALL' },
  { x: lotPoint(LOTS.residency, -16, -11)[0], z: lotPoint(LOTS.residency, -16, -11)[1], r: 9, label: 'CHAMUNDI RESIDENCY' },
  ...COLLEGES.map((c) => {
    const f = c.d / 2 + 3
    return { x: c.x + Math.sin(c.rot) * f, z: c.z + Math.cos(c.rot) * f, r: 7, label: c.sign.title === 'CAVA' ? 'CAVA · ACADEMY OF VISUAL ARTS' : c.sign.title }
  }),
  { x: TONGA.x, z: TONGA.z, r: 5, label: 'TONGA STAND' },
  { x: lotPoint(LOTS.shops[3], 42, -6)[0], z: lotPoint(LOTS.shops[3], 42, -6)[1], r: 4.5, label: 'MYSORE PAK STORES' },
  // the streets themselves, last, so anything nearer wins
  ...STREETS.filter((s) => s.name).flatMap((s) =>
    s.pts.slice(0, -1).map((p, i) => {
      const q = s.pts[i + 1]
      return { x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, r: Math.hypot(q[0] - p[0], q[1] - p[1]) / 2 + s.hw, label: s.name }
    }),
  ),
]

// ---------------------------------------------------------------------------
// Street life — hand-placed props (design.md §6.2). Every one has a reason.
// ---------------------------------------------------------------------------

const [S0, S1, , S3] = LOTS.shops
export const SCOOTERS = [
  { ...moved(LOTS.residency, -20.6, -12.4, 0.15), color: C.WALL_POWDER }, // residency stilt parking
  { ...moved(LOTS.residency, -18.7, -12.7, -0.1), color: C.SIGN_RED },
  { ...moved(S1, 29.6, -6.7, Math.PI + 0.08), color: C.WALL_WHITE }, // outside Mysore Silk House
  { ...moved(S1, 30.7, -6.6, Math.PI - 0.06), color: C.RAIL_GREEN },
  { ...moved(S3, 40.2, -6.7, Math.PI + 0.1), color: C.WALL_BUTTER },
  { ...moved(LOTS.labs, -11.4, 6.9, 0.12), color: C.FLAME }, // outside Chandana Labs
]

/** Corner street signs, real names: green boards on posts. */
function cornerSign(id: string, seg: number, t: number, side: 'L' | 'R', spec: SignSpec) {
  const k = behind(id, seg, t, side, 0.7)
  // the board runs along the street, readable from it
  return { x: k.x, z: k.z, rot: k.rot, spec }
}
export const STREET_SIGNS = [
  cornerSign('srr-n', 2, 0.8, 'R', { title: 'SAYYAJI RAO ROAD', kn: 'ಸಯ್ಯಾಜಿ ರಾವ್ ರಸ್ತೆ', sub: 'DEVARAJA MOHALLA, MYSURU', bg: '#2F6B4F', fg: '#FFF6E5' }),
  cornerSign('avr-w', 0, 0.05, 'L', { title: 'ALBERT VICTOR ROAD', kn: 'ಆಲ್ಬರ್ಟ್ ವಿಕ್ಟರ್ ರಸ್ತೆ', sub: 'TO THE PALACE NORTH GATE ▸', bg: '#2F6B4F', fg: '#FFF6E5' }),
  cornerSign('ash-s', 0, 0.14, 'R', { title: 'ASHOKA ROAD', kn: 'ಅಶೋಕ ರಸ್ತೆ', sub: 'DODDA GADIYARA ▸', bg: '#2F6B4F', fg: '#FFF6E5' }),
  cornerSign('srr-s', 0, 0.12, 'L', { title: 'SAYYAJI RAO ROAD', kn: 'ಸಯ್ಯಾಜಿ ರಾವ್ ರಸ್ತೆ', sub: 'CITY BUS STAND', bg: '#2F6B4F', fg: '#FFF6E5' }),
  cornerSign('hrs', 1, 0.5, 'R', { title: 'HANUMANTHA RAO STREET', kn: 'ಹನುಮಂತ ರಾವ್ ಬೀದಿ', bg: '#2F6B4F', fg: '#FFF6E5' }),
]

export const POSTERS = [
  { ...moved(LOTS.residency, -12.6, -8.27, 0), spec: { title: 'YOGA CLASSES', kn: 'ಯೋಗ ತರಗತಿ', sub: '6 AM · CURZON PARK', bg: C.KERB_YELLOW, fg: '#22171F' } },
  { ...moved(LOTS.residency, -10.6, -8.27, 0), spec: { title: 'DESIGN MEETUP', sub: 'SAT 11 AM · CHANDANA LABS', bg: '#22171F', fg: '#C99263' } },
  { ...moved(LOTS.labs, -8.27, 16, Math.PI / 2), spec: { title: 'VEENA CLASSES', kn: 'ವೀಣೆ ತರಗತಿ', sub: 'MYSORE BANI · ALL AGES', bg: C.SILK_MAROON, fg: C.SILK_GOLD } },
  { ...moved(LOTS.labs, -8.27, 19.4, Math.PI / 2), spec: { title: 'DASARA EXHIBITION', kn: 'ದಸರಾ ವಸ್ತುಪ್ರದರ್ಶನ', sub: 'EVERY EVENING · NEAR THE PALACE', bg: C.WALL_WHITE, fg: C.SIGN_RED } },
]

export const RANGOLI = [
  { ...moved(LOTS.labs, -14.4, 7.0), s: 1.3, seed: 1 },
  { ...moved(LOTS.residency, -16.5, -7.0), s: 1.2, seed: 2 },
  { ...moved(S3, 42, -7.0), s: 1.1, seed: 3 },
]

/** Manholes on the carriageways. */
export const MANHOLES: [number, number][] = [
  [kerb('avr-w', 0, 0.3, 'L').x, kerb('avr-w', 0, 0.3, 'L').z + 2.2],
  [kerb('avr-w', 0, 0.66, 'R').x, kerb('avr-w', 0, 0.66, 'R').z - 1.8],
  [kerb('srr-n', 2, 0.5, 'L').x - 2.4, kerb('srr-n', 2, 0.5, 'L').z],
  [kerb('srr-s', 0, 0.3, 'R').x + 2, kerb('srr-s', 0, 0.3, 'R').z],
  [kerb('ash-s', 0, 0.55, 'L').x + 1.8, kerb('ash-s', 0, 0.55, 'L').z],
]

export const DUSTBIN = behind('avr-w', 0, 0.025, 'L', 0.9)
export const CRATES = moved(S0, 26.7, -7.6)

box(colliders, COCONUT_CART.x - 0.65, COCONUT_CART.x + 0.65, COCONUT_CART.z - 0.65, COCONUT_CART.z + 0.65, 0, 2.6)
for (const s of SCOOTERS) colliders.push(turnedBox(s.x, s.z, 0.8, 1.9, s.rot, 0, 1.2))
for (const s of STREET_SIGNS) box(colliders, s.x - 0.15, s.x + 0.15, s.z - 0.15, s.z + 0.15, 0, 3)
box(colliders, DUSTBIN.x - 0.35, DUSTBIN.x + 0.35, DUSTBIN.z - 0.35, DUSTBIN.z + 0.35, 0, 1)
colliders.push(turnedBox(MARKET_STALL.x, MARKET_STALL.z, 3.8, 1.6, MARKET_STALL.rot, 0, 3))
colliders.push(turnedBox(TONGA.x, TONGA.z, 1.5, 4.9, TONGA.rot, 0, 2.6))
colliders.push(turnedBox(TRIN_TRIN.x, TRIN_TRIN.z, 5.2, 1.6, TRIN_TRIN.rot, 0, 1.2))
box(colliders, CLOCK_TOWER.x - 2.1, CLOCK_TOWER.x + 2.1, CLOCK_TOWER.z - 2.1, CLOCK_TOWER.z + 2.1, 0, 30)
box(colliders, CRATES.x - 0.3, CRATES.x + 0.3, CRATES.z - 0.25, CRATES.z + 0.25, 0, 1)
// the bus stop: back panel + bench, roof (camera)
colliders.push(turnedBox(...lotish(BUS_STOP, 0, -0.675), 4.4, 0.75, BUS_STOP.rot, 0, 3))
colliders.push(turnedBox(...lotish(BUS_STOP, 0, 0.125), 4.4, 2.35, BUS_STOP.rot, 2.5, 3.2))
// the bus stand: buses and platform shelters are in the bus stand polygon
for (const b of BUS_BAYS) colliders.push(turnedBox(b.x, b.z, b.w, b.d, b.rot, 0, b.h))

/** A point in a prop's own frame (local x across, local z toward its front) → world. */
function lotish(p: { x: number; z: number; rot: number }, lx: number, lz: number): [number, number] {
  const c = Math.cos(p.rot)
  const s = Math.sin(p.rot)
  return [p.x + lx * c + lz * s, p.z - lx * s + lz * c]
}
