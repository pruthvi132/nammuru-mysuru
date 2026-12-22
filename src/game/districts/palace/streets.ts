// The Palace Quarter's streets, as they really run: traced from OpenStreetMap (© OpenStreetMap contributors, ODbL)
// around Krishna Rajendra Circle, Albert Victor Road and the palace's north gate, then tidied by hand: two-way pairs
// merged into one road, the smallest lanes left out. Game metres, north = −Z, east = +X; one metre here is about
// 4.35 m of the real city, so the whole quarter is the walk from K.R. Circle to New Statue Circle.

export type Street = {
  id: string
  /** As it's signed (empty for lanes with no name). */
  name: string
  kn?: string
  /** Half the carriageway, kerb to kerb. */
  hw: number
  pts: [number, number][]
  /** Draw a centre line (two-way roads). */
  centre?: boolean
}

export const STREETS: Street[] = [
  { id: 'srr-n', name: 'SAYYAJI RAO ROAD', kn: 'ಸಯ್ಯಾಜಿ ರಾವ್ ರಸ್ತೆ', hw: 4.6, centre: true, pts: [[-74, -143.2], [-57.6, -86.6], [-48.7, -54], [-35.2, -8]] },
  {
    id: 'srr-s',
    name: 'SAYYAJI RAO ROAD',
    kn: 'ಸಯ್ಯಾಜಿ ರಾವ್ ರಸ್ತೆ',
    hw: 4.6,
    centre: true,
    pts: [[-32.2, 5], [-45.5, 53], [-48, 58.5], [-55, 92.3], [-55, 99.1], [-52.4, 111.4], [-50.5, 116.5], [-40.4, 135.1]],
  },
  { id: 'avr-w', name: 'ALBERT VICTOR ROAD', kn: 'ಆಲ್ಬರ್ಟ್ ವಿಕ್ಟರ್ ರಸ್ತೆ', hw: 4.6, centre: true, pts: [[-27, 0.2], [29, 10.5]] },
  { id: 'avr-e', name: 'ALBERT VICTOR ROAD', kn: 'ಆಲ್ಬರ್ಟ್ ವಿಕ್ಟರ್ ರಸ್ತೆ', hw: 4.2, centre: true, pts: [[42, 12.5], [54, 15.6], [116.6, 31.6], [138.8, 35.9]] },
  { id: 'ash-s', name: 'ASHOKA ROAD', kn: 'ಅಶೋಕ ರಸ್ತೆ', hw: 4.2, centre: true, pts: [[37.7, 5.3], [39.5, -22]] },
  { id: 'ash-n', name: 'ASHOKA ROAD', kn: 'ಅಶೋಕ ರಸ್ತೆ', hw: 3.6, centre: true, pts: [[39.5, -22], [43.5, -30], [47.5, -60], [54.3, -134.9]] },
  // the fork that goes round the west side of Dodda Gadiyara, and on north
  { id: 'dg-w', name: '', hw: 3, pts: [[39.5, -22], [34.6, -25.6], [33.1, -31], [32.6, -37], [33.9, -58.2]] },
  { id: 'dg-link', name: '', hw: 3, pts: [[17, -46.4], [33.1, -36.3], [43.5, -30]] },
  { id: 'ddu', name: 'D. DEVARAJA URS ROAD', kn: 'ದೇವರಾಜ ಅರಸು ರಸ್ತೆ', hw: 3.8, centre: true, pts: [[-38.6, -1.8], [-60, -4], [-164, -16]] },
  { id: 'hrs', name: 'HANUMANTHA RAO STREET', kn: 'ಹನುಮಂತ ರಾವ್ ಬೀದಿ', hw: 3, pts: [[-21.7, -33.9], [-21.6, -37.1], [-19.7, -44.4], [-17.4, -68.5]] },
  { id: 'gandhi-w', name: '', hw: 3, pts: [[-21.7, -33.9], [-18.2, -32.5], [7.9, -46.8]] },
  { id: 'srr-link', name: '', hw: 2.6, pts: [[-21.7, -33.9], [-39.9, -31.4]] },
  { id: 'harsha', name: 'SRI HARSHA ROAD', kn: 'ಶ್ರೀ ಹರ್ಷ ರಸ್ತೆ', hw: 3, pts: [[39.8, -6], [54, -3.3], [116.2, 8.4]] },
  { id: 'chandragupta', name: 'CHANDRAGUPTA ROAD', kn: 'ಚಂದ್ರಗುಪ್ತ ರಸ್ತೆ', hw: 3.2, pts: [[43.5, -30], [54, -33.5], [86.3, -44.1], [91.6, -46.6]] },
  { id: 'nw-lane', name: '', hw: 2.4, pts: [[-21.6, -37.1], [-31.1, -67.7], [-42.2, -89.4]] },
]

/** Roundabouts: centre, the raised island, and the outer kerb. */
export type Circle = { id: string; name: string; kn: string; x: number; z: number; island: number; outer: number }
export const CIRCLES: Circle[] = [
  { id: 'kr', name: 'KRISHNA RAJENDRA CIRCLE', kn: 'ಕೃಷ್ಣರಾಜೇಂದ್ರ ವೃತ್ತ', x: -33.1, z: -1.7, island: 3.6, outer: 9.4 },
  { id: 'nsc', name: 'NEW STATUE CIRCLE', kn: 'ಹೊಸ ಪ್ರತಿಮೆ ವೃತ್ತ', x: 35.8, z: 11.2, island: 3.4, outer: 9.2 },
  { id: 'gandhi', name: 'GANDHI SQUARE', kn: 'ಗಾಂಧಿ ಚೌಕ', x: 12.1, z: -50.2, island: 3.2, outer: 8.6 },
]

/** Dodda Gadiyara stands on its own island where Ashoka Road forks. */
export const DG_ISLAND = { x: 37.4, z: -29, r: 2.9 }

/** The paved walk from New Statue Circle through the north gate into the palace grounds. */
export const GATE_WALK = { x: 32.4, z0: 19, z1: 77, hw: 2.6 }

/**
 * Amba Vilas, south of the north gate, its porch turned to face the gate (the real main front faces east; this way
 * the lights read from the street). `rot` turns the model, whose front is built facing +Z.
 */
export const PALACE_AT = { x: 32.3, z: 100, rot: Math.PI }

/** The north gate of the fort, and the walls either side (OSM's compound edge, straightened). */
export const NORTH_GATE = { x: 32.3, z: 35.5, open: 4.2 }
export const FORT_RUNS: [number, number, number, number][] = [
  [-31.1, 57.3, -27.2, 29.6],
  [-27.2, 29.6, 21.5, 36.3],
  [24.5, 34.6, 30.2, 35.5],
  [36.9, 38.6, 73.3, 43.3],
  [73.3, 43.3, 97.3, 48.4],
]
/** The two bastions that flank the gate (OSM shows them jutting north of the wall). */
export const BASTIONS: [number, number, number, number][] = [
  [21.5, 24.5, 28.2, 36.2],
  [34.6, 36.9, 29.8, 38.6],
]

/** Parks and lawns, as OSM draws them (Curzon Park gets its railings and paths separately). */
export const LAWNS: { name: string; poly: [number, number][] }[] = [
  {
    name: 'VISHNUVARDHAN PARK',
    poly: [[50.6, 17.8], [47.3, 18.2], [44.7, 19.6], [38.2, 24.1], [37.8, 24.8], [37.2, 29.6], [37.4, 38.4], [56.8, 42]],
  },
  { name: '', poly: [[53.5, 13.2], [48, 8.5], [46.7, 7.4], [44.1, 4.2], [42.4, 1.4], [41.8, -3.2], [53, -1]] },
]
export const CURZON: [number, number][] = [[-6.1, 8.2], [20.7, 12.6], [24, 16.7], [20.7, 35.7], [-10.5, 31.8]]
export const BUS_STAND: [number, number][] = [
  [-20.1, 4.4], [-11.8, 5.8], [-7, 6.6], [-9.1, 19.8], [-15.7, 25.3], [-19.1, 27.3], [-22.5, 28.5], [-28.1, 29.3], [-31.8, 12.8], [-26.3, 11], [-22.7, 8.4], [-21, 6.1],
]

// --- geometry --------------------------------------------------------------------------------------------

function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const vx = bx - ax
  const vz = bz - az
  const l = vx * vx + vz * vz
  const t = l ? Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l)) : 0
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t))
}

export function inPoly(x: number, z: number, poly: [number, number][]) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i]
    const [xj, zj] = poly[j]
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside
  }
  return inside
}

/** What's underfoot at (x, z): carriageway, a roundabout's island, the gate walk, or footpath. */
export function streetKind(x: number, z: number): 'road' | 'island' | 'walk' | 'path' {
  if (Math.hypot(x - DG_ISLAND.x, z - DG_ISLAND.z) < DG_ISLAND.r) return 'island'
  for (const c of CIRCLES) {
    const d = Math.hypot(x - c.x, z - c.z)
    if (d < c.island) return 'island'
    if (d < c.outer) return 'road'
  }
  for (const s of STREETS) {
    const p = s.pts
    for (let i = 1; i < p.length; i++) if (segDist(x, z, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]) < s.hw) return 'road'
  }
  if (Math.abs(x - GATE_WALK.x) < GATE_WALK.hw && z > GATE_WALK.z0 && z < GATE_WALK.z1) return 'path'
  return 'walk'
}

/** Nearest street (by kerb distance), for the HUD and the map. */
export function nearestStreet(x: number, z: number): { s: Street; d: number } | null {
  let best: { s: Street; d: number } | null = null
  for (const s of STREETS) {
    const p = s.pts
    for (let i = 1; i < p.length; i++) {
      const d = segDist(x, z, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]) - s.hw
      if (!best || d < best.d) best = { s, d }
    }
  }
  return best
}

export const street = (id: string) => STREETS.find((s) => s.id === id)!

/**
 * A spot on a street's kerb: `t` of the way along segment `seg`, on its left or right (as you travel the way the
 * points run). Returns the kerb point and the turn (three.js rotation.y) that faces the street from there.
 */
export function kerb(id: string, seg: number, t: number, side: 'L' | 'R') {
  const s = street(id)
  const [ax, az] = s.pts[seg]
  const [bx, bz] = s.pts[seg + 1]
  const l = Math.hypot(bx - ax, bz - az)
  const ux = (bx - ax) / l
  const uz = (bz - az) / l
  // with north = −Z and east = +X, the left of travel is (uz, −ux)
  const nx = side === 'L' ? uz : -uz
  const nz = side === 'L' ? -ux : ux
  const x = ax + (bx - ax) * t + nx * s.hw
  const z = az + (bz - az) * t + nz * s.hw
  return { x, z, rot: Math.atan2(-nx, -nz), nx, nz, ux, uz }
}

/** Facing vector for a turn. */
export const faceOf = (rot: number): [number, number] => [Math.sin(rot), Math.cos(rot)]
