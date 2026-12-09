import { registerDistrict, type Surface } from '../active'
import { BEEDU, BORRBO, BREW_LAB, GOKULAM_PORTAL, KALIDASA_POST, ROAMBAY_GK, TRIPPR, ZOSTEL, gateAt, gateLine, GOKULAM_TREES, MAIN, MEDIAN, MEDIAN_GAP, SECTOR_PARK, SHIP_CLUB, SIDE, XROAD, gokulamColliders, gokulamGround } from './layout'
import { coworkLandmarks } from '../../coworking'

// Gokulam 3rd Stage, Mysuru — the café, yoga and indie builder district.

function surface(x: number, z: number): Surface {
  if (Math.abs(z) < MEDIAN && Math.abs(x) > MEDIAN_GAP) return 'grass'
  if (Math.abs(z) < MAIN || (z < -MAIN && Math.abs(x) < SIDE)) return 'asphalt'
  if (x < -SIDE && z > XROAD.z0 && z < XROAD.z1) return 'asphalt' // the cross street
  if (x > SECTOR_PARK.x0 && x < SECTOR_PARK.x1 && z > SECTOR_PARK.z0 && z < SECTOR_PARK.z1) {
    const onPath = (Math.abs(x - 27.5) < 0.8 && z < 18) || (Math.abs(z - 18.4) < 0.8 || Math.abs(z - 30.4) < 0.8) || Math.abs(x - 19.5) < 0.8 || Math.abs(x - 35.5) < 0.8
    return onPath ? 'pavers' : 'grass'
  }
  if (Math.abs(x - SHIP_CLUB.x) < 7 && z > 10 && z < 12.8) return 'kota' // timber deck
  if (Math.hypot(x - GOKULAM_PORTAL.x, z - GOKULAM_PORTAL.z) < 3.4) return 'kota'
  return 'pavers'
}

registerDistrict({
  id: 'gokulam',
  colliders: gokulamColliders,
  ground: (x, z) => gokulamGround(x, z) + (Math.hypot(x - GOKULAM_PORTAL.x, z - GOKULAM_PORTAL.z) < 3.4 ? 0.1 : 0),
  surface,
  landmarks: [
    { x: GOKULAM_PORTAL.x, z: GOKULAM_PORTAL.z, r: 6, label: 'PORTAL PLAZA' },
    ...coworkLandmarks('gokulam'),
    { x: SHIP_CLUB.x, z: 11, r: 8.5, label: 'THE SHALA HOUSE' },
    { x: ZOSTEL.gate, z: gateLine(ZOSTEL) + 1.4, r: 5.5, label: 'ZOSTEL MYSORE' },
    { x: BORRBO.gate, z: gateLine(BORRBO) + 1.4, r: 5.5, label: 'PALACE HOSTEL BY BORRBO' },
    { x: BEEDU.gate, z: gateLine(BEEDU) + 1.4, r: 5.5, label: 'BEEDU BACKPACKERS' },
    { x: gateAt(ROAMBAY_GK)[0] + 1.6, z: ROAMBAY_GK.gate, r: 5, label: 'ROAMBAY GOKULAM' },
    { x: TRIPPR.x - TRIPPR.d / 2 - 5, z: TRIPPR.z + 1, r: 5, label: 'TRIPPR MYSURU' },
    { x: BREW_LAB.x, z: 11, r: 7.5, label: 'ANOKHI GARDEN' },
    { x: 27, z: 10.5, r: 9, label: 'THE MURAL WALL' },
    { x: 27.5, z: 24, r: 10, label: 'GOKULAM PARK' },
    { x: KALIDASA_POST[0] - 2, z: KALIDASA_POST[1] + 2, r: 5, label: 'KALIDASA ROAD' },
    { x: 20, z: -11, r: 8, label: 'SRI DURGA BHAVAN' },
    { x: 8, z: -32, r: 7.5, label: 'VVCE' },
    { x: 2, z: 28.5, r: 6.5, label: 'NIE' },
    { x: 0, z: -24, r: 12, label: '4TH CROSS' },
    { x: 0, z: 0, r: 46, label: 'GOKULAM MAIN ROAD' },
  ],
  area: '3RD STAGE',
  spawn: { x: GOKULAM_PORTAL.x, z: 14.6, face: Math.PI },
  portal: GOKULAM_PORTAL,
  arrival: { x: GOKULAM_PORTAL.x, z: GOKULAM_PORTAL.z - 6.5, face: Math.PI },
  spots: {
    'gokulam-shipclub': { label: 'THE SHALA HOUSE', blurb: 'On the co-working deck after morning practice', slots: [[-19, 9.8, Math.PI], [-14, 9.8, Math.PI + 0.3], [-21, 10.4, Math.PI - 0.4]] },
    'gokulam-brewlab': { label: 'ANOKHI GARDEN', blurb: 'Breakfast after morning practice', slots: [[-36, 9.4, Math.PI], [-32, 9.4, Math.PI + 0.3], [-39.5, 11.2, Math.PI / 2]] },
    'gokulam-mural': { label: 'THE MURAL WALL', blurb: 'In front of "Nidhanave Pradhana"', slots: [[20, 10.6, 0], [33, 10.6, 0.3], [24, 10.5, -0.3]] },
    'gokulam-park': { label: 'GOKULAM PARK', blurb: 'Under the rain tree', slots: [[22.5, 20, -0.6], [31, 28.5, 2.4], [26, 22.8, 0.2]] },
    'gokulam-mess': { label: 'SRI DURGA BHAVAN', blurb: 'Banana buns and coffee', slots: [[20.5, -10.2, 0], [14, -10.2, 0.3], [26.5, -10.2, -0.3]] },
    'gokulam-vvce': { label: 'VVCE', blurb: 'Outside the college gate', slots: [[6.4, -27.2, Math.PI / 2], [6.4, -36.4, Math.PI / 2 + 0.3], [6.7, -29, Math.PI / 2 - 0.3]] },
    'gokulam-cross': { label: '4TH CROSS', blurb: 'Under the avenue trees', slots: [[-6.6, -20, Math.PI / 2], [6.6, -30, -Math.PI / 2], [6.6, -18, -Math.PI / 2]] },
  },
  breaks: [
    // (face = the way they look: at the café counter / shop front)
    ...[-38, -34, -30].map((x) => ({ x, z: 9.3, face: 0 })),
    { x: 20, z: -10.1, face: Math.PI },
    { x: 14, z: -10.1, face: Math.PI },
    { x: 26, z: -10.1, face: Math.PI },
    { x: -16, z: 9.7, face: 0 },
  ],
  trees: GOKULAM_TREES.filter((t) => t.kind === 'rain').map((t) => ({ x: t.x, z: t.z })),
  radio: [BREW_LAB.x, 2.4, BREW_LAB.z + 1],
  orbit: [0, 3, 8],
})
