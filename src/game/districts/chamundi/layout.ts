import type { AABB } from '../../layout'
import { portalColliders } from '../palace'
import { rng } from '../../textures'

// Chamundi Hill (ಚಾಮುಂಡಿ ಬೆಟ್ಟ) — the climb.
//
//   South (+Z): the foot of the hill. Flower, coconut and kumkum stalls; the portal; the stone gateway.
//   The steps climb north (−Z) up the slope: 1,000 of them in the real hill, 64 here, painted turmeric.
//   About 700 steps up (here, step 45): a terrace to the east with the monolithic Nandi.
//   North, on the summit: the plaza, Mahishasura to the west, the view to the east, and the temple's gopuram.
//
// The hill is a real slope: ground() rises with every step, and the stairs are stepped, so you climb them.

export const FOOT_Z = 24 // the first step
export const TOP_Z = -22 // the last step: the summit plaza begins here
export const RISE = 16 // how high the summit is above the foot
export const STEPS = 64
export const STAIR = 2.6 // the stairway's half-width
export const RUN = (FOOT_Z - TOP_Z) / STEPS

/** 0 at the foot, 1 at the top. */
export const hillT = (z: number) => Math.min(1, Math.max(0, (FOOT_Z - z) / (FOOT_Z - TOP_Z)))

/** The step you're on (0 = the ground at the foot, STEPS = the summit). */
export const stepAt = (z: number) => Math.min(STEPS, Math.max(0, Math.ceil(hillT(z) * STEPS - 1e-6)))

/** The Nandi terrace, about 700 steps up (the real hill's Nandi is near the 700th step). */
export const NANDI_STEP = 45
const nz = FOOT_Z - NANDI_STEP * RUN
export const TERRACE = { x0: STAIR + 0.6, x1: 23, z0: nz - 5.5, z1: nz + 4.5, y: (RISE * NANDI_STEP) / STEPS }
export const NANDI = { x: 12, z: nz - 0.6, face: -Math.PI / 2 } // faces the steps; the shrine is behind it
export const SHRINE = { x: 19.2, z: nz - 0.6 }

/** The summit: the temple at the back, Mahishasura to the west, the view to the east. */
export const GOPURAM = { x: 0, z: -43 }
export const MAHISHASURA = { x: -14, z: -30 }
export const VIEW = { x: 15, z: -23 }

export const CH_PORTAL = { x: -13, z: 38, face: Math.PI }

/** The stalls at the foot: [x, z, kind]. */
export const STALLS: [number, number, 'flowers' | 'pooja' | 'kumkum'][] = [
  [9, 30.5, 'flowers'],
  [15.5, 30.5, 'pooja'],
  [22, 30.5, 'kumkum'],
]

export const onStair = (x: number, z: number) => Math.abs(x) <= STAIR + 0.35 && z < FOOT_Z + 0.4 && z > TOP_Z - 0.4
export const onTerrace = (x: number, z: number) => x > TERRACE.x0 - 0.6 && x < TERRACE.x1 && z > TERRACE.z0 && z < TERRACE.z1

/** Where people and you stand. */
export function chGround(x: number, z: number) {
  if (z <= TOP_Z) return RISE
  if (onTerrace(x, z)) return TERRACE.y
  if (onStair(x, z)) return (RISE * stepAt(z)) / STEPS
  return RISE * hillT(z)
}

/** The hill as drawn: the walkable parts exactly, the slopes around them rough, the ridge tapering away. */
export function terrainHeight(x: number, z: number) {
  const walk = chGround(x, z)
  const ax = Math.abs(x)
  // the plain in front of the hill
  if (z > FOOT_Z + 1) {
    const foot = Math.max(0, 1 - (z - FOOT_Z - 1) / 3)
    return ax > 46 ? foot * 2 * Math.max(0, 1 - (ax - 46) / 60) : 0
  }
  if (onStair(x, z) || onTerrace(x, z)) return walk
  // the summit plateau, then the far side of the hill falling away
  // (past z = −52 the far side drops away; before it the drawn plateau sits exactly on the paved summit)
  let h = z <= TOP_Z ? RISE - Math.max(0, -z - 52) * 0.15 : RISE * hillT(z)
  // the ridge runs east–west and tapers past the play area
  if (ax > 40) h *= Math.max(0.35, 1 - (ax - 40) / 140)
  // rock and scrub: rough everywhere off the paths
  const n = Math.sin(x * 0.37 + z * 0.21) * 0.6 + Math.sin(x * 0.11 - z * 0.43) * 0.9 + Math.sin(x * 0.83 + z * 0.67) * 0.25
  const away = Math.min(1, Math.max(0, (ax - STAIR - 1.5) / 6))
  const plateau = z <= TOP_Z && ax < 30 && z > -46 ? 0 : 1
  return h + n * away * plateau * 0.9
}

// --- colliders -------------------------------------------------------------------------------------

export const chColliders: AABB[] = []
const box = (x0: number, x1: number, z0: number, z1: number, y0 = -2, y1 = 40) =>
  chColliders.push({ min: [Math.min(x0, x1), y0, Math.min(z0, z1)], max: [Math.max(x0, x1), y1, Math.max(z0, z1)] })

const W = STAIR + 0.35 // parapet line
// the foot of the hill: a retaining wall either side of the gateway, so the climb is the stairway
box(-60, -W, FOOT_Z - 0.6, FOOT_Z + 0.4)
box(W, 60, FOOT_Z - 0.6, FOOT_Z + 0.4)
// the stairway's parapets (the east one opens onto the Nandi terrace, level with its step)
box(-W - 0.5, -W, TOP_Z, FOOT_Z)
box(W, W + 0.5, nz + 1.4, FOOT_Z)
box(W, W + 0.5, TOP_Z, nz - 1.4)
// the terrace: walled on its three other sides
box(W, TERRACE.x1, TERRACE.z0 - 0.5, TERRACE.z0)
box(W, TERRACE.x1, TERRACE.z1, TERRACE.z1 + 0.5)
box(TERRACE.x1, TERRACE.x1 + 0.5, TERRACE.z0, TERRACE.z1)
// the Nandi and the boulder shrine behind it
box(NANDI.x - 3.8, NANDI.x + 3.8, NANDI.z - 2.4, NANDI.z + 2.4)
box(SHRINE.x - 1.8, SHRINE.x + 2.4, SHRINE.z - 2.6, SHRINE.z + 2.6)
// the summit's railing over the slope (open where the steps arrive)
box(-40, -W, TOP_Z - 0.2, TOP_Z + 0.3, RISE - 1, RISE + 1.2)
box(W, 40, TOP_Z - 0.2, TOP_Z + 0.3, RISE - 1, RISE + 1.2)
// the plateau's edges
box(-31, -30.5, -48, TOP_Z)
box(30.5, 31, -48, TOP_Z)
// the temple: the gopuram and the compound wall either side of it
box(GOPURAM.x - 7, GOPURAM.x + 7, GOPURAM.z - 4.4, GOPURAM.z + 4.4)
box(-31, GOPURAM.x - 7, GOPURAM.z - 0.4, GOPURAM.z + 0.4)
box(GOPURAM.x + 7, 31, GOPURAM.z - 0.4, GOPURAM.z + 0.4)
// Mahishasura on his pedestal
box(MAHISHASURA.x - 2.2, MAHISHASURA.x + 2.2, MAHISHASURA.z - 2.2, MAHISHASURA.z + 2.2)
// the stalls
for (const [x, z] of STALLS) box(x - 2.4, x + 2.4, z - 1.2, z + 1.4, -1, 3)
// the gateway's pillars
for (const s of [-1, 1]) box(s * (STAIR + 0.2), s * (STAIR + 1.2), FOOT_Z + 0.5, FOOT_Z + 1.5)
chColliders.push(...portalColliders(CH_PORTAL.x, CH_PORTAL.z, CH_PORTAL.face))

/** Boulders on the slopes, for the eye only: [x, z, size, seed]. */
export const BOULDERS: [number, number, number, number][] = (() => {
  const r = rng(733)
  const out: [number, number, number, number][] = []
  for (let i = 0; i < 70; i++) {
    const x = (r() * 2 - 1) * 60
    const z = TOP_Z + 2 + r() * (FOOT_Z - TOP_Z - 4)
    if (Math.abs(x) < STAIR + 3 || onTerrace(x, z) || (x > 0 && x < 27 && Math.abs(z - nz) < 9)) continue
    out.push([x, z, 0.6 + r() * 1.8, i])
  }
  return out
})()

/** Scrub trees on the slopes and around the summit: [x, z, scale, seed]. */
export const SCRUB: [number, number, number, number][] = (() => {
  const r = rng(911)
  const out: [number, number, number, number][] = []
  for (let i = 0; i < 46; i++) {
    const x = (r() * 2 - 1) * 56
    const z = TOP_Z + 1 + r() * (FOOT_Z - TOP_Z - 2)
    if (Math.abs(x) < STAIR + 4 || (x > 0 && x < 27 && Math.abs(z - nz) < 8)) continue
    out.push([x, z, 0.55 + r() * 0.5, 940 + i])
  }
  for (const [x, z] of [[-26, -30], [-24, -44], [24, -44], [27, -33], [-28, -38]]) out.push([x, z, 0.9, 990 + out.length])
  return out
})()

/** Bonnet macaques: they own the parapets. [x, z, facing] */
export const MONKEYS: [number, number, number][] = [
  [-W - 0.25, 12, 0.8],
  [W + 0.25, 4, -2.2],
  [-W - 0.25, -6, 1.6],
  [-W - 0.25, -18, -0.4],
  [8, TOP_Z + 0.05, 3.1],
]
