import { BOUNDS } from '../layout'
import type { DistrictDef } from '../districts/active'
import type { DistrictId } from '../districts/registry'
import { SHORE } from '../districts/manasagangotri/layout'
import { CIRCLES, STREETS } from '../districts/palace/streets'

// THE MAP: each district drawn from its own ground (what you walk on: road, footpath, lawn, stone) and its buildings
// (the colliders tall enough to be one), north up. Drawn once per district into a canvas the mini-map and the full
// map both cut from.

/** The map shows a little past where you can walk. */
export const EXTENT = BOUNDS + 4
/** pixels per metre in the cached picture */
export const PX = 5

const C = {
  ground: [226, 214, 194],
  pavers: [233, 223, 205],
  kota: [228, 216, 195],
  grass: [181, 205, 150],
  road: [255, 255, 255],
  roadEdge: [196, 178, 148],
  water: [156, 199, 224],
  building: '#D6C6AC',
  buildingEdge: '#A88E6B',
} as const

/** Where a district's walkable map says water, not ground. */
const WATER: Partial<Record<DistrictId, (x: number, z: number) => boolean>> = {
  manasagangotri: (_x, z) => z < SHORE,
}

const cache = new Map<DistrictId, HTMLCanvasElement>()

export function baseMap(def: DistrictDef): HTMLCanvasElement {
  const hit = cache.get(def.id)
  if (hit) return hit
  const size = Math.round(EXTENT * 2 * PX)
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(size, size)
  const water = WATER[def.id]
  const kind = new Uint8Array(size * size) // 1 = road
  for (let j = 0; j < size; j++) {
    const z = -EXTENT + (j + 0.5) / PX
    for (let i = 0; i < size; i++) {
      const x = -EXTENT + (i + 0.5) / PX
      let col: readonly number[]
      if (water?.(x, z)) col = C.water
      else {
        const s = def.surface(x, z)
        if (s === 'asphalt') {
          col = C.road
          kind[j * size + i] = 1
        } else col = s === 'grass' ? C.grass : s === 'kota' ? C.kota : C.pavers
      }
      const o = (j * size + i) * 4
      img.data[o] = col[0]
      img.data[o + 1] = col[1]
      img.data[o + 2] = col[2]
      img.data[o + 3] = 255
    }
  }
  // a darker edge where road meets anything else, like a kerb line on a printed map
  for (let j = 1; j < size - 1; j++)
    for (let i = 1; i < size - 1; i++) {
      const k = j * size + i
      if (!kind[k]) continue
      if (kind[k - 1] && kind[k + 1] && kind[k - size] && kind[k + size]) continue
      const o = k * 4
      img.data[o] = C.roadEdge[0]
      img.data[o + 1] = C.roadEdge[1]
      img.data[o + 2] = C.roadEdge[2]
    }
  ctx.putImageData(img, 0, 0)

  // buildings: colliders a storey tall or more and at least a room across (not walls, posts, benches or the lake)
  ctx.fillStyle = C.building
  ctx.strokeStyle = C.buildingEdge
  ctx.lineWidth = 1.2
  for (const b of def.colliders) {
    const w = b.obb ? b.obb.hx * 2 : b.max[0] - b.min[0]
    const d = b.obb ? b.obb.hz * 2 : b.max[2] - b.min[2]
    if (b.max[1] - b.min[1] < 2.6 || w < 1.2 || d < 1.2 || w > 40 || d > 40) continue
    if (water && water((b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2)) continue
    if (b.obb) {
      const o = b.obb
      ctx.save()
      ctx.translate((o.x + EXTENT) * PX, (o.z + EXTENT) * PX)
      // canvas y is world z: the box's local x axis is (c, -s) there
      ctx.transform(o.c, -o.s, o.s, o.c, 0, 0)
      ctx.fillRect(-o.hx * PX, -o.hz * PX, o.hx * 2 * PX, o.hz * 2 * PX)
      ctx.strokeRect(-o.hx * PX + 0.5, -o.hz * PX + 0.5, o.hx * 2 * PX - 1, o.hz * 2 * PX - 1)
      ctx.restore()
      continue
    }
    const x = (b.min[0] + EXTENT) * PX
    const y = (b.min[2] + EXTENT) * PX
    ctx.fillRect(x, y, w * PX, d * PX)
    ctx.strokeRect(x + 0.5, y + 0.5, w * PX - 1, d * PX - 1)
  }
  cache.set(def.id, c)
  return c
}

type RoadLabel = { name: string; x: number; z: number; alongX?: boolean; angle?: number }

/** The Palace Quarter's street names, along each named street's stretch inside the quarter (kept upright). */
function palaceLabels(): RoadLabel[] {
  const out: RoadLabel[] = []
  const B = 40
  for (const s of STREETS) {
    if (!s.name) continue
    for (let i = 1; i < s.pts.length; i++) {
      const [ax, az] = s.pts[i - 1]
      const [bx, bz] = s.pts[i]
      // the part of the segment inside the quarter
      let t0 = 0
      let t1 = 1
      for (const [p, d] of [
        [ax, bx - ax],
        [az, bz - az],
      ]) {
        if (Math.abs(d) < 1e-6) {
          if (Math.abs(p) > B) t1 = -1
          continue
        }
        const ta = (-B - p) / d
        const tb = (B - p) / d
        t0 = Math.max(t0, Math.min(ta, tb))
        t1 = Math.min(t1, Math.max(ta, tb))
      }
      if (t1 - t0 < 0.05 || Math.hypot(bx - ax, bz - az) * (t1 - t0) < 14) continue
      const t = (t0 + t1) / 2
      let angle = Math.atan2(bz - az, bx - ax)
      if (angle > Math.PI / 2) angle -= Math.PI
      if (angle < -Math.PI / 2) angle += Math.PI
      out.push({ name: s.name, x: ax + (bx - ax) * t, z: az + (bz - az) * t, angle })
    }
  }
  for (const c of CIRCLES) if (Math.abs(c.x) < B && Math.abs(c.z) < B) out.push({ name: c.id === 'kr' ? 'K.R. CIRCLE' : c.name, x: c.x, z: c.z + c.outer + 2.2, angle: 0 })
  return out
}

/** Road names to letter on the map, where they read best. Real names only. */
export const ROAD_LABELS: Partial<Record<DistrictId, RoadLabel[]>> = {
  palace: palaceLabels(),
  gokulam: [
    { name: 'GOKULAM MAIN ROAD', x: 20, z: 0, alongX: true },
    { name: 'GOKULAM MAIN ROAD', x: -26, z: 0, alongX: true },
    { name: '4TH CROSS', x: 0, z: -36, alongX: false },
  ],
  manasagangotri: [
    { name: 'UNIVERSITY ROAD', x: -22, z: 0, alongX: true },
    { name: 'UNIVERSITY ROAD', x: 30, z: 0, alongX: true },
    { name: 'KUKKARAHALLI LAKE', x: 0, z: -30, alongX: true },
  ],
  market: [{ name: 'SAYYAJI RAO ROAD', x: -14, z: 0, alongX: true }],
}

/** Pin colours, the same as the walk guide's labels. */
export const KIND_COLOUR: Record<string, string> = {
  heritage: '#6E1F2B',
  college: '#2F5D7A',
  food: '#8A5530',
  nature: '#2F737C',
  street: '#1F8A70',
  stay: '#4B3F8C',
  work: '#3A5A40',
}
