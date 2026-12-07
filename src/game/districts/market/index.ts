import { registerDistrict, type Surface } from '../active'
import { CART, CHIKKA, SODA, onIsland, GATE, RAHEES, ROAMBAY, XPLOREST, GURU, MARKET_FRONT, MK_PORTAL, MK_TREES, PLAZA, ROAD, SHOP_FRONT, STALLS, eatery, mkColliders, mkGround } from './layout'

// Devaraja Market — Mysuru's old-town food lane: the market, Mysore Pak, butter dosa, pulao, Andhra meals.

function surface(x: number, z: number): Surface {
  if (onIsland(x, z)) return 'kota'
  if (Math.abs(z) < ROAD) return 'asphalt'
  if (z > SHOP_FRONT && x > PLAZA.x0 && x < PLAZA.x1) return 'kota'
  if (z < MARKET_FRONT && Math.abs(x - GATE.x) < GATE.w / 2) return 'kota' // under the gate arch
  return 'pavers'
}

const front = SHOP_FRONT - 1.1
const LABEL = { mallige: 'MYSORE MALLIGE', betel: 'MYSORE BETEL LEAF', banana: 'NANJANGUD RASABALE', kumkum: 'KUMKUM CONES' } as const

registerDistrict({
  id: 'market',
  colliders: mkColliders,
  ground: (x, z) => mkGround(x, z) + (Math.hypot(x - MK_PORTAL.x, z - MK_PORTAL.z) < 3.4 ? 0.1 : 0),
  surface,
  landmarks: [
    { x: MK_PORTAL.x, z: MK_PORTAL.z, r: 6, label: 'PORTAL PLAZA' },
    { x: GATE.x, z: MARKET_FRONT + 1.5, r: 6.5, label: 'DEVARAJA MARKET' },
    { x: GURU.x, z: MARKET_FRONT + 1.4, r: 5, label: 'GURU SWEET MART' },
    ...STALLS.map(([x, kind]) => ({ x, z: MARKET_FRONT + 2.2, r: 3.6, label: LABEL[kind] })),
    { x: eatery('gtr').x, z: front, r: 5.2, label: 'GAYATHRI TIFFIN ROOM' },
    { x: eatery('rrr').x, z: front, r: 5.2, label: 'HOTEL RRR' },
    { x: eatery('hanumanthu').x + 1, z: front, r: 5.2, label: 'HOTEL HANUMANTHU' },
    { x: eatery('mylari').x, z: front, r: 4.8, label: 'VINAYAKA MYLARI' },
    { x: CART.x, z: CART.z, r: 3.2, label: 'CHURUMURI CART' },
    { x: SODA.x, z: front, r: 3.8, label: 'BRAHMIN’S SODA FACTORY' },
    { x: CHIKKA.x, z: CHIKKA.z, r: 9, label: 'CHIKKA GADIYARA' },
    { x: ROAMBAY.x, z: front - 0.6, r: 5, label: 'ROAMBAY HOSTELS' },
    { x: XPLOREST.x, z: MARKET_FRONT + 2, r: 4.4, label: 'XPLOREST' },
    { x: RAHEES.x, z: MARKET_FRONT + 2, r: 4.2, label: 'RAHEES BI ROAMBAY' },
  ],
  area: 'DEVARAJA MOHALLA',
  spawn: { x: -14, z: 1.2, face: Math.PI * 0.82 },
  portal: MK_PORTAL,
  arrival: { x: MK_PORTAL.x, z: MK_PORTAL.z - 6.5, face: Math.PI },
  spots: {
    'mk-gate': {
      label: 'DEVARAJA MARKET GATE',
      blurb: 'At the market gate, a string of mallige in hand',
      slots: [[GATE.x - 4.4, MARKET_FRONT + 2.6, 0.3], [GATE.x + 4.2, MARKET_FRONT + 2.8, -0.4], [GATE.x, MARKET_FRONT + 3.4, 0]],
    },
    'mk-guru': {
      label: 'GURU SWEET MART',
      blurb: 'At the counter, buying Mysore Pak',
      slots: [[GURU.x - 1.8, MARKET_FRONT + 1.6, Math.PI], [GURU.x + 1.6, MARKET_FRONT + 1.7, Math.PI + 0.2], [GURU.x, MARKET_FRONT + 3.0, Math.PI - 0.3]],
    },
    'mk-mylari': {
      label: 'MYLARI QUEUE',
      blurb: 'In the queue for a butter dosa',
      slots: [[eatery('mylari').x - 1.2, SHOP_FRONT - 1.4, 0], [eatery('mylari').x + 1.3, SHOP_FRONT - 1.6, 0.2], [eatery('mylari').x, SHOP_FRONT - 3.0, 0]],
    },
    'mk-rrr': {
      label: 'HOTEL RRR',
      blurb: 'Waiting for a banana-leaf meal',
      slots: [[eatery('rrr').x - 1.6, SHOP_FRONT - 1.5, 0], [eatery('rrr').x + 1.6, SHOP_FRONT - 1.4, -0.2], [eatery('rrr').x, SHOP_FRONT - 2.9, 0.1]],
    },
    'mk-churumuri': {
      label: 'CHURUMURI CART',
      blurb: 'Eating churumuri out of a paper cone',
      slots: [[CART.x - 2.2, CART.z - 1.0, 1.0], [CART.x + 2.2, CART.z - 1.1, -1.0], [CART.x, CART.z - 2.3, 0]],
    },
  },
  breaks: [
    { x: eatery('gtr').x - 1.5, z: SHOP_FRONT - 1.4, face: 0 },
    { x: eatery('hanumanthu').x, z: SHOP_FRONT - 1.4, face: 0 },
    { x: CART.x - 1.8, z: CART.z - 1.2, face: 0.8 },
    { x: GURU.x, z: MARKET_FRONT + 1.6, face: Math.PI },
  ],
  trees: MK_TREES.filter((t) => t.kind === 'rain').map((t) => ({ x: t.x, z: t.z })),
  radio: [eatery('gtr').x + 3, 2.6, SHOP_FRONT + 0.6],
  orbit: [-4, 3, 0],
})
