import { BASE, type AABB, type TreeSpec } from '../../layout'
import { portalColliders } from '../palace'

// Devaraja Market, Mysuru — the old town's food lane. One street (along X, z = 0):
//
//   North (−Z): Devaraja Market's arcaded front, the gate arch in the middle, flower / betel / banana / kumkum
//               sellers on the footpath, and Guru Sweet Mart in the market's corner shop (east end)
//   South (+Z): the eateries the city queues for — Gayathri Tiffin Room, Hotel RRR, Hotel Hanumanthu,
//               Vinayaka Mylari — and the churumuri cart on the footpath
//
// In the real city these are a short walk (or an auto ride) apart: Mylari is in Nazarbad, GTR in
// Chamundipuram, Hanumanthu in Mandi Mohalla, RRR on Gandhi Square. The game puts them on one lane, and the walk guide
// says where each one really is.

export const ROAD = 4.2 // road half-width to the kerb
export const NORTH_WALK = 5.2 // footpath depth in front of the market
export const SOUTH_WALK = 3.6 // footpath depth in front of the eateries
export const MARKET_FRONT = -(ROAD + NORTH_WALK) // −9.4: the market's front wall
export const SHOP_FRONT = ROAD + SOUTH_WALK // 7.8: the eateries' front walls

/** The market building: a long arcade, the gate arch, a corner shop for Guru Sweet Mart. */
export const MARKET = { x0: -34, x1: 26, depth: 16 }
export const GATE = { x: -4, w: 6.4 }
export const GURU = { x: 21.5, w: 8 } // the corner shop, inside the market building's east end

export type Eatery = { id: 'gtr' | 'rrr' | 'hanumanthu' | 'mylari'; x: number; w: number; d: number }
export const EATERIES: Eatery[] = [
  { id: 'gtr', x: -22, w: 10, d: 9 },
  { id: 'rrr', x: -9.5, w: 9, d: 10 },
  { id: 'hanumanthu', x: 2.5, w: 9, d: 9 },
  { id: 'mylari', x: 13, w: 6.4, d: 8 },
]
export const eatery = (id: Eatery['id']) => EATERIES.find((e) => e.id === id)!

/** The churumuri cart on the south footpath, past Mylari. */
export const CART = { x: 21, z: 6.1 }
/** Hanumanthu's wood-fired pulao pots, on the footpath beside the shop. */
export const POTS = { x: eatery('hanumanthu').x + eatery('hanumanthu').w / 2 + 1.6, z: SHOP_FRONT - 1.3 }

/** Sellers on the market's footpath, backs to the arcade: [x, kind]. The gate stays clear. */
export const STALLS: [number, 'mallige' | 'betel' | 'banana' | 'kumkum'][] = [
  [-26, 'mallige'],
  [-17.5, 'betel'],
  [7.5, 'banana'],
  [13.5, 'kumkum'],
]
export const STALL_Z = MARKET_FRONT + 1.0

/** Scooters parked on the market's footpath, nose to the road: [x, z, colour]. */
export const SCOOTERS: [number, number, string][] = [
  [-31.2, -5.6, '#C4252F'],
  [1.6, -5.4, '#2E6FA3'],
  [2.5, -5.5, '#E9E4DA'],
]
/** Ledges either side of the gate passage where the flower sellers keep their baskets. */
export const LEDGE = 0.95

/** Two backpacker hostels that are really neighbours on Dewans Road, a short auto ride away; the game sets them
 *  facing each other at the lane's east end. Roambay is an old house with a portico; Xplorest a plain three-storey block. */
export const ROAMBAY = { x: 37, w: 12 }
export const XPLOREST = { x: 39.5, w: 8 }
/** Rahees bi Roambay, a garden house from the same family (really on Ramaiah Road), between Guru's corner and Xplorest. */
export const RAHEES = { x: (26 + XPLOREST.x - XPLOREST.w / 2) / 2, w: XPLOREST.x - XPLOREST.w / 2 - 26 }
/** Roambay's bikes on the footpath, nose to the wall: [x, colour]. */
export const ROAMBAY_BIKES: [number, string][] = [
  [ROAMBAY.x - 3.6, '#2E6FA3'],
  [ROAMBAY.x - 4.3, '#C4252F'],
]

/** Chikka Gadiyara, the little clock tower (1886), on its own round island at the lane's west end, in front of the
 *  plaza. In the real city it stands at the market's south gate, near K. R. Circle. r = the island's radius. */
export const CHIKKA = { x: -42, z: 0, r: 3.4 }
/** Brahmin's Soda Factory, a narrow shop-house in the south row past Mylari (really in Mandi Mohalla, off Old Bank Road). */
export const SODA = { x: 26, w: 5.2 }

export const MK_PORTAL = { x: -36, z: 10.5, face: Math.PI }
/** The portal's plaza between the street's west end and GTR. */
export const PLAZA = { x0: -46, x1: -27 }

export const MK_TREES: TreeSpec[] = [
  { x: -44, z: -7, s: 1.15, seed: 611, kind: 'rain' },
  { x: 34, z: -7.2, s: 1.0, seed: 612, kind: 'rain' },
  { x: 30, z: 7.4, s: 0.9, seed: 613, kind: 'gulmohar' },
  { x: -43, z: 6.4, s: 1.0, seed: 614, kind: 'rain' },
]

export const onIsland = (x: number, z: number) => Math.hypot(x - CHIKKA.x, z - CHIKKA.z) < CHIKKA.r

export function mkGround(x: number, z: number) {
  if (Math.abs(z) < ROAD && !onIsland(x, z)) return 0
  return BASE
}

// --- colliders ---------------------------------------------------------------

export const mkColliders: AABB[] = []
const box = (x0: number, x1: number, z0: number, z1: number, y0 = 0, y1 = 30) =>
  mkColliders.push({ min: [Math.min(x0, x1), y0, Math.min(z0, z1)], max: [Math.max(x0, x1), y1, Math.max(z0, z1)] })

// the market: its front wall either side of the gate; through the gate you can step under the arch, no further.
// Beyond its two ends, old-town houses close the street.
box(MARKET.x0, GATE.x - GATE.w / 2, MARKET_FRONT - MARKET.depth, MARKET_FRONT)
box(GATE.x + GATE.w / 2, MARKET.x1, MARKET_FRONT - MARKET.depth, MARKET_FRONT)
box(-70, MARKET.x0, MARKET_FRONT - 20, MARKET_FRONT)
box(MARKET.x1, 70, MARKET_FRONT - 20, MARKET_FRONT)
box(GATE.x - GATE.w / 2, GATE.x + GATE.w / 2, MARKET_FRONT - MARKET.depth, MARKET_FRONT - 3.2)
// the gate's two towers stand a metre proud of the facade
box(GATE.x - GATE.w / 2 - 1.5, GATE.x - GATE.w / 2 + 0.1, MARKET_FRONT, MARKET_FRONT + 1.0)
box(GATE.x + GATE.w / 2 - 0.1, GATE.x + GATE.w / 2 + 1.5, MARKET_FRONT, MARKET_FRONT + 1.0)
// Guru Sweet Mart's counter (the shop is open to the footpath)
box(GURU.x - GURU.w / 2 + 0.4, GURU.x + GURU.w / 2 - 0.4, MARKET_FRONT - 0.2, MARKET_FRONT + 0.75, 0, 1.2)
// the sellers
for (const [x] of STALLS) box(x - 2.3, x + 2.3, STALL_Z - 0.9, STALL_Z + 0.9, 0, 3)
// the eateries: walls, with the front counters open to the street (you stand at the counter, not behind it)
for (const e of EATERIES) {
  box(e.x - e.w / 2, e.x + e.w / 2, SHOP_FRONT + 1.2, SHOP_FRONT + e.d)
  box(e.x - e.w / 2, e.x - e.w / 2 + 0.5, SHOP_FRONT, SHOP_FRONT + 1.2)
  box(e.x + e.w / 2 - 0.5, e.x + e.w / 2, SHOP_FRONT, SHOP_FRONT + 1.2)
  box(e.x - e.w / 2 + 0.5, e.x + e.w / 2 - 0.5, SHOP_FRONT + 0.7, SHOP_FRONT + 1.2, 0, 1.2) // the counter
}
// the gaps between the eateries are walled lanes (you can't wander behind the row); the portal has a little
// plaza of its own at the west end, walled at the back
box(-70, PLAZA.x0, SHOP_FRONT + 0.4, SHOP_FRONT + 12)
box(PLAZA.x0, PLAZA.x1, SHOP_FRONT + 7, SHOP_FRONT + 12)
box(eatery('mylari').x + eatery('mylari').w / 2, 70, SHOP_FRONT + 0.4, SHOP_FRONT + 12)
for (let i = 0; i < EATERIES.length - 1; i++) {
  const a = EATERIES[i]
  const b = EATERIES[i + 1]
  box(a.x + a.w / 2, b.x - b.w / 2, SHOP_FRONT + 0.4, SHOP_FRONT + 12)
}
for (const s of [-1, 1]) {
  const edge = GATE.x + (s * GATE.w) / 2
  box(edge, edge - s * LEDGE, MARKET_FRONT - 3.2, MARKET_FRONT, 0, 0.7)
}
for (const [x, z] of SCOOTERS) box(x - 0.3, x + 0.3, z - 0.65, z + 0.75, 0, 1.3)
// Roambay's portico pillars and pots, and its bikes
for (const px of [-1.35, 1.35]) box(ROAMBAY.x + px - 0.25, ROAMBAY.x + px + 0.25, SHOP_FRONT - 0.65, SHOP_FRONT + 0.4, 0, 3.4)
for (const px of [-2.15, 2.15]) box(ROAMBAY.x + px - 0.25, ROAMBAY.x + px + 0.25, SHOP_FRONT - 0.3, SHOP_FRONT + 0.4, 0, 1)
for (const [x] of ROAMBAY_BIKES) box(x - 0.3, x + 0.3, SHOP_FRONT - 1.4, SHOP_FRONT + 0.4, 0, 1.2)
box(CART.x - 1.3, CART.x + 1.3, CART.z - 0.7, CART.z + 0.7, 0, 2.2)
// the clock tower's plinth (the island round it is a step up, like the footpath)
box(CHIKKA.x - 1.5, CHIKKA.x + 1.5, CHIKKA.z - 1.5, CHIKKA.z + 1.5)
// the soda counter stands a little proud of the shop row
box(SODA.x - SODA.w / 2, SODA.x + SODA.w / 2, SHOP_FRONT - 0.35, SHOP_FRONT + 0.4, 0, 1.2)
box(POTS.x - 1.4, POTS.x + 1.4, POTS.z - 0.7, POTS.z + 0.7, 0, 1.6)
for (const t of MK_TREES) {
  const r = t.kind === 'gulmohar' ? 0.3 : 0.45 * t.s
  box(t.x - r, t.x + r, t.z - r, t.z + r, 0, 4)
}
mkColliders.push(...portalColliders(MK_PORTAL.x, MK_PORTAL.z, MK_PORTAL.face))
