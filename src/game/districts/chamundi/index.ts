import { registerDistrict, type Surface } from '../active'
import { CH_PORTAL, FOOT_Z, GOPURAM, MAHISHASURA, NANDI, STAIR, STALLS, TERRACE, TOP_Z, VIEW, chColliders, chGround, onStair, onTerrace } from './layout'

// Chamundi Hill — the 1,000 steps, the Nandi, Mahishasura and the temple at the top.

function surface(x: number, z: number): Surface {
  if (onStair(x, z) || onTerrace(x, z)) return 'kota'
  if (z <= TOP_Z) return 'pavers'
  if (z > FOOT_Z) return 'pavers'
  return 'grass'
}

const nandiZ = NANDI.z

registerDistrict({
  id: 'chamundi',
  colliders: chColliders,
  ground: chGround,
  surface,
  landmarks: [
    { x: CH_PORTAL.x, z: CH_PORTAL.z, r: 6, label: 'PORTAL PLAZA' },
    { x: 9, z: nandiZ, r: 8, label: 'NANDI' },
    { x: MAHISHASURA.x, z: MAHISHASURA.z, r: 6.5, label: 'MAHISHASURA' },
    { x: VIEW.x, z: VIEW.z, r: 8, label: 'THE VIEW' },
    { x: GOPURAM.x, z: GOPURAM.z + 8, r: 13.5, label: 'CHAMUNDESHWARI TEMPLE' },
    { x: 0, z: (FOOT_Z + TOP_Z) / 2, r: (FOOT_Z - TOP_Z) / 2, label: 'THE 1,000 STEPS' },
    { x: 14, z: 31, r: 12, label: 'FOOT OF THE HILL' },
  ],
  area: 'CHAMUNDI BETTA',
  spawn: { x: 0, z: FOOT_Z + 7, face: Math.PI },
  portal: CH_PORTAL,
  arrival: { x: CH_PORTAL.x + 6, z: CH_PORTAL.z - 2, face: Math.PI },
  spots: {
    'ch-foot': { label: 'FOOT OF THE HILL', blurb: 'By the flower stalls, before the climb', slots: STALLS.map(([x, z]) => [x, z + 2.4, Math.PI] as [number, number, number]) },
    'ch-nandi': { label: 'NANDI', blurb: 'Resting at the Nandi, 700 steps up', slots: [[5.2, nandiZ + 2.6, Math.PI / 2 + 0.4], [5.4, nandiZ - 2.8, Math.PI / 2 - 0.4], [7, nandiZ + 3.4, Math.PI / 2]] },
    'ch-view': { label: 'THE VIEW', blurb: 'At the railing, looking out over Mysuru', slots: [[11, TOP_Z - 0.8, 0], [15.5, TOP_Z - 0.8, 0.2], [20, TOP_Z - 0.8, -0.2]] },
    'ch-temple': { label: 'CHAMUNDESHWARI TEMPLE', blurb: 'Outside the temple gopuram', slots: [[-4, GOPURAM.z + 6.5, 0], [4, GOPURAM.z + 6.5, 0], [-7, GOPURAM.z + 8, 0.4]] },
  },
  breaks: [
    ...STALLS.map(([x, z]) => ({ x, z: z + 2.2, face: Math.PI })),
    { x: 11, z: VIEW.z - 0.6, face: 0 },
    { x: 20, z: VIEW.z - 0.6, face: 0 },
  ],
  trees: [
    { x: -STAIR - 8, z: 10 },
    { x: STAIR + 10, z: 14 },
    { x: -20, z: -10 },
    { x: 24, z: -30 },
  ],
  radio: null,
  orbit: [0, 9, -2],
})

void TERRACE
