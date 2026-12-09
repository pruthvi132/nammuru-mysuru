import { registerDistrict, type Surface } from '../active'
import { BUND, CANTEEN, ROW_ST, DRIVE, GATE_Z, GREEN, MG_PORTAL, MG_TREES, ROAD, mgColliders, mgGround, LEO, onSideStreets } from './layout'
import { coworkLandmarks } from '../../coworking'

// Manasagangotri — the University of Mysore campus by Kukkarahalli Lake.

function surface(x: number, z: number): Surface {
  if (Math.abs(z) < ROAD || (z > ROAD && Math.abs(x) < DRIVE) || onSideStreets(x, z)) return 'asphalt'
  if (z > BUND.z0 && z < BUND.z1) return 'kota' // the bund's stone walkway
  if (Math.hypot(x - MG_PORTAL.x, z - MG_PORTAL.z) < 3.4) return 'kota'
  if (x > ROW_ST.x0 && z >= ROW_ST.z1 && z < ROW_ST.walk) return 'pavers' // the footpath along the co-working row
  if (z > ROAD + 4 && Math.abs(x) > DRIVE + 1.5) return 'grass' // campus lawns
  return 'pavers'
}

registerDistrict({
  id: 'manasagangotri',
  colliders: mgColliders,
  ground: (x, z) => mgGround(x, z) + (Math.hypot(x - MG_PORTAL.x, z - MG_PORTAL.z) < 3.4 ? 0.1 : 0),
  surface,
  landmarks: [
    { x: MG_PORTAL.x, z: MG_PORTAL.z, r: 6, label: 'PORTAL PLAZA' },
    ...coworkLandmarks('manasagangotri'),
    { x: 0, z: GATE_Z, r: 5, label: 'MANASAGANGOTRI GATE' },
    { x: CANTEEN.x, z: CANTEEN.z, r: 5, label: 'GANGOTRI CANTEEN' },
    { x: 0, z: 22, r: 9, label: 'CRAWFORD HALL' },
    { x: 26, z: 8, r: 7, label: 'SJCE' },
    { x: -34, z: 9, r: 7, label: 'AIISH' },
    { x: LEO.x, z: LEO.wall - 1.6, r: 4.6, label: 'LEO VISHROAM' },
    { x: GREEN.x, z: GREEN.wall - 1.6, r: 5, label: 'MALGUDI COFFEE SHOP' },
    { x: 0, z: -10, r: 46, label: 'KUKKARAHALLI LAKE' },
  ],
  area: 'UNIVERSITY ROAD',
  spawn: { x: 2, z: -9.6, face: Math.PI },
  portal: MG_PORTAL,
  arrival: { x: MG_PORTAL.x, z: MG_PORTAL.z - 6.5, face: Math.PI },
  spots: {
    'mg-bund': { label: 'KUKKARAHALLI BUND', blurb: 'On the evening walk by the lake', slots: [[-16, -9.4, Math.PI], [0, -9.2, Math.PI + 0.3], [12, -9.4, Math.PI - 0.3], [26, -9.3, Math.PI]] },
    'mg-gate': { label: 'MANASAGANGOTRI GATE', blurb: 'Under the campus gate', slots: [[-5.2, 7.2, Math.PI], [5.2, 7.4, Math.PI + 0.2], [-5.4, 11.8, 0.4]] },
    'mg-canteen': { label: 'GANGOTRI CANTEEN', blurb: 'Tea and gossip at the canteen', slots: [[7.4, 7.6, 0], [10.6, 7.6, 0.3], [12.2, 9.2, -1.2]] },
    'mg-crawford': { label: 'CRAWFORD HALL', blurb: 'On the steps where results go up', slots: [[-4.5, 22.4, Math.PI], [4.6, 22.4, Math.PI], [-9, 23, Math.PI - 0.3]] },
  },
  breaks: [
    { x: 7.6, z: 8.2, face: 0 },
    { x: 10.4, z: 8.2, face: 0 },
    ...[-22, 6, 30].map((x) => ({ x, z: -10.2, face: Math.PI })),
  ],
  trees: MG_TREES.filter((t) => t.kind === 'rain').map((t) => ({ x: t.x, z: t.z })),
  radio: [CANTEEN.x, 2.4, CANTEEN.z + 1],
  orbit: [0, 3, -6],
})
