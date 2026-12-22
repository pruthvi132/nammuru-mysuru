// Places in the district where a real person can choose to hang out.
// Each slot is [x, z, facing], in the Palace Quarter, clear of props and the sample cast.

import { BUS_STOP, COCONUT_CART, LOTS, colliders } from '../layout'
import { lotPoint, lotRot, type Lot } from '../districts/palace/lots'
import { CIRCLES, streetKind } from '../districts/palace/streets'

export type SpotId = 'darshini' | 'shops' | 'park' | 'busstop' | 'coconut' | 'peepal' | 'residency' | 'junction'

/** Old-frame slots (as first hand-placed around the made-up crossroads), moved with their scene onto the real street. */
const via = (l: Lot, slots: [number, number, number][]): [number, number, number][] =>
  slots.map(([x, z, f]) => {
    const [nx, nz] = lotPoint(l, x, z)
    return [nx, nz, lotRot(l, f)]
  })

/** Round K.R. Circle: the four corners between the roads that leave it. */
const KR = CIRCLES[0]
const clear = (x: number, z: number) =>
  streetKind(x, z) === 'walk' &&
  colliders.every((b) => x < b.min[0] - 0.7 || x > b.max[0] + 0.7 || z < b.min[2] - 0.7 || z > b.max[2] + 0.7)
/** The first clear footpath spot out from the circle at about angle `a`, facing the statue. */
const corner = (a: number): [number, number, number] => {
  for (let r = KR.outer + 1; r < KR.outer + 6; r += 0.25)
    for (const da of [0, 0.08, -0.08, 0.16, -0.16, 0.24, -0.24]) {
      const x = KR.x + Math.cos(a + da) * r
      const z = KR.z + Math.sin(a + da) * r
      if (clear(x, z)) return [x, z, Math.atan2(KR.x - x, KR.z - z)]
    }
  const x = KR.x + Math.cos(a) * (KR.outer + 1.25)
  const z = KR.z + Math.sin(a) * (KR.outer + 1.25)
  return [x, z, Math.atan2(KR.x - x, KR.z - z)]
}

export const SPOTS: Record<SpotId, { label: string; blurb: string; slots: [number, number, number][] }> = {
  darshini: {
    label: 'INDRA CAFÉ’S PARAS',
    blurb: 'Ghee roast dose and filter coffee',
    slots: via(LOTS.cafe, [
      [18, -5.85, Math.PI],
      [18.65, -7.0, -0.9],
      [16.6, -9.6, Math.PI],
      [12.4, -9.6, Math.PI],
    ]),
  },
  shops: {
    label: 'SAYYAJI RAO ROAD',
    blurb: 'Outside the shops on the main road',
    slots: [
      ...via(LOTS.shops[0], [
        [22.4, -6.3, Math.PI],
        [25.2, -6.4, Math.PI - 0.3],
      ]),
      ...via(LOTS.shops[1], [
        [27.8, -6.3, Math.PI],
        [32.5, -6.2, Math.PI + 0.3],
      ]),
    ],
  },
  park: {
    label: 'CURZON PARK',
    blurb: 'On a bench by Albert Victor Road',
    slots: via(LOTS.park, [
      [16.0, 15.6, 0],
      [23.4, 20.0, -Math.PI / 2],
      [16.0, 25.0, Math.PI],
      [22.5, 17.0, -2.4],
    ]),
  },
  busstop: {
    label: 'CITY BUS STOP',
    blurb: 'Waiting for the 201 to Chamundi Hill',
    slots: via({ from: { x: 24, z: 6.9, rot: Math.PI }, to: BUS_STOP }, [
      [25.2, 5.35, Math.PI],
      [23.0, 5.35, Math.PI - 0.3],
      [27.4, 6.4, Math.PI + 0.4],
    ]),
  },
  coconut: {
    label: 'COCONUT CART',
    blurb: 'Tender coconut break',
    slots: via({ from: { x: 6.6, z: 18.2, rot: 0 }, to: COCONUT_CART }, [
      [5.75, 17.0, 0.5],
      [7.5, 16.8, -0.5],
      [6.0, 15.7, 0.2],
    ]),
  },
  peepal: {
    label: 'CHANDANA LABS',
    blurb: 'At the startup house gate',
    slots: via(LOTS.labs, [
      [-17.4, 7.3, Math.PI],
      [-13.9, 7.7, Math.PI + 0.3],
      [-19.0, 7.0, Math.PI - 0.2],
    ]),
  },
  residency: {
    label: 'CHAMUNDI RESIDENCY',
    blurb: 'Outside the apartment gate',
    slots: via(LOTS.residency, [
      [-14.0, -6.9, 0.3],
      [-18.9, -7.0, -0.3],
      [-11.5, -6.6, 0],
    ]),
  },
  junction: {
    label: 'K.R. CIRCLE',
    blurb: 'On the corner at Krishna Rajendra Circle',
    slots: [corner(-0.55), corner(0.9), corner(2.35), corner(-2.5)],
  },
}

export const SPOT_IDS = Object.keys(SPOTS) as SpotId[]

export const NEIGHBOURHOODS = [
  'Palace Quarter',
  'Gokulam',
  'Vijayanagar',
  'Kuvempunagar',
  'Saraswathipuram',
  'Jayalakshmipuram',
  'VV Mohalla',
  'Hebbal',
  'Bogadi',
  'Elsewhere',
]
