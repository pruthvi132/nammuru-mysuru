import ClipperLib from 'clipper-lib'
import { FAR_STREETS } from './osm'
import { CIRCLES, DG_ISLAND, STREETS } from './streets'

// The Palace Quarter's ground as shapes: every carriageway (the streets you walk, and the ones beyond) merged into
// one outline, and the footpath as everything else. RoadNet extrudes the footpath to kerb height, so its edges are
// the kerbs, following each street and roundabout exactly. Clipper works in integers: centimetres here.

/** How far the drawn city reaches (the walkable quarter is ±46). */
export const REACH = 132
const S = 100

type Pt = [number, number]
/** A piece of ground: its outline and any holes, in game metres ([x, z]). */
export type Piece = { outer: Pt[]; holes: Pt[][] }

const ip = (x: number, z: number): ClipperLib.IntPoint => ({ X: Math.round(x * S), Y: Math.round(z * S) })
const back = (p: ClipperLib.Path): Pt[] => p.map((q) => [q.X / S, q.Y / S])

function disc(cx: number, cz: number, r: number, n: number): ClipperLib.Path {
  const out: ClipperLib.Path = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    out.push(ip(cx + Math.cos(a) * r, cz + Math.sin(a) * r))
  }
  return out
}

const square = (r: number): ClipperLib.Path => [ip(-r, -r), ip(r, -r), ip(r, r), ip(-r, r)]

function clip(type: ClipperLib.ClipType, subject: ClipperLib.Paths, clipBy: ClipperLib.Paths): ClipperLib.Paths {
  const c = new ClipperLib.Clipper()
  c.AddPaths(subject, ClipperLib.PolyType.ptSubject, true)
  c.AddPaths(clipBy, ClipperLib.PolyType.ptClip, true)
  const out: ClipperLib.Paths = []
  c.Execute(type, out, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero)
  return out
}

function pieces(type: ClipperLib.ClipType, subject: ClipperLib.Paths, clipBy: ClipperLib.Paths): Piece[] {
  const c = new ClipperLib.Clipper()
  c.AddPaths(subject, ClipperLib.PolyType.ptSubject, true)
  c.AddPaths(clipBy, ClipperLib.PolyType.ptClip, true)
  const tree = new ClipperLib.PolyTree()
  c.Execute(type, tree, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero)
  return ClipperLib.JS.PolyTreeToExPolygons(tree).map((e) => ({ outer: back(e.outer), holes: e.holes.map(back) }))
}

/** A street, kerb to kerb, with round ends and bends. */
function carriageway(pts: Pt[], hw: number): ClipperLib.Paths {
  const co = new ClipperLib.ClipperOffset(2, 0.08 * S)
  co.AddPath(
    pts.map(([x, z]) => ip(x, z)),
    ClipperLib.JoinType.jtRound,
    ClipperLib.EndType.etOpenRound,
  )
  const out: ClipperLib.Paths = []
  co.Execute(out, hw * S)
  return out
}

let cache: { roads: ClipperLib.Paths; footpath: Piece[]; footpathPaths: ClipperLib.Paths } | null = null

function build() {
  if (cache) return cache
  // every carriageway and roundabout at once: one union is far quicker than one at a time
  const all: ClipperLib.Paths = []
  for (const s of STREETS) all.push(...carriageway(s.pts, s.hw))
  for (const f of FAR_STREETS) {
    const [hw, , ...c] = f
    const pts: Pt[] = []
    for (let i = 0; i + 1 < c.length; i += 2) pts.push([c[i], c[i + 1]])
    all.push(...carriageway(pts, hw))
  }
  all.push(...CIRCLES.map((c) => disc(c.x, c.z, c.outer, 64)))
  let roads = clip(ClipperLib.ClipType.ctIntersection, all, [square(REACH)])
  const islands = [...CIRCLES.map((c) => disc(c.x, c.z, c.island, 40)), disc(DG_ISLAND.x, DG_ISLAND.z, DG_ISLAND.r, 32)]
  roads = clip(ClipperLib.ClipType.ctDifference, roads, islands)
  const footpathPaths = clip(ClipperLib.ClipType.ctDifference, [square(REACH)], roads)
  const footpath = pieces(ClipperLib.ClipType.ctDifference, [square(REACH)], roads)
  cache = { roads, footpath, footpathPaths }
  return cache
}

/** The footpath (everything that isn't carriageway), in pieces with holes. */
export const footpathPieces = () => build().footpath

/** The carriageways as plain outlines (for the map). */
export const roadOutlines = (): Pt[][] => build().roads.map(back)

/** A polygon (a lawn, the gate walk) cut to the footpath, so overlays never spill onto the road. */
export function onFootpath(poly: Pt[]): Piece[] {
  return pieces(
    ClipperLib.ClipType.ctIntersection,
    [poly.map(([x, z]) => ip(x, z))],
    build().footpathPaths,
  )
}
