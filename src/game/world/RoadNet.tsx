'use client'

import * as THREE from 'three'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { C } from '@/lib/palette'
import { BASE } from '../layout'
import { groundMat, mat, texMat, type KerbMask } from '../materials'
import { asphaltTex, grassTex, paverTex, repeated } from '../textures'
import { footpathPieces, onFootpath, REACH, type Piece } from '../districts/palace/ground'
import { PALACE_COMPOUND } from '../districts/palace/osm'
import { CIRCLES, DG_ISLAND, GATE_WALK, LAWNS, STREETS, kerb } from '../districts/palace/streets'

// The Palace Quarter's ground, from its real street outlines: asphalt underneath, the footpath extruded to kerb
// height on top (its sides are the black-and-yellow kerbs, following every street and roundabout), lawns and the gate
// walk laid over it, and the paint on the carriageways.

/** Game [x, z] → the shape plane's [x, y] (the shape is laid flat with rotateX(−π/2), so y = −z). */
const shapeOf = (p: Piece) => {
  const s = new THREE.Shape(p.outer.map(([x, z]) => new THREE.Vector2(x, -z)))
  for (const h of p.holes) s.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))))
  return s
}

function kerbTexture() {
  const c = document.createElement('canvas')
  c.width = 2
  c.height = 1
  const g = c.getContext('2d')!
  g.fillStyle = C.KERB_YELLOW
  g.fillRect(0, 0, 1, 1)
  g.fillStyle = C.KERB_BLACK
  g.fillRect(1, 0, 1, 1)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.NearestFilter
  t.minFilter = THREE.NearestFilter
  t.colorSpace = THREE.SRGBColorSpace
  // a metre of yellow, a metre of black
  t.repeat.set(0.5, 1)
  return t
}

/**
 * Where the kerbs are, for the road's wear: the footpath drawn white on black, then blurred (shrunk and grown back),
 * so it fades out over the first few metres of carriageway. Dust and sand gather there; oil and polish in the middle.
 */
let kerbs: KerbMask | null = null
function kerbMask(): KerbMask {
  if (kerbs) return kerbs
  const S = 512
  const c = document.createElement('canvas')
  c.width = c.height = S
  const g = c.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, S, S)
  const px = (v: number) => ((v + REACH) / (REACH * 2)) * S
  g.fillStyle = '#fff'
  g.beginPath()
  for (const p of footpathPieces())
    for (const ring of [p.outer, ...p.holes])
      ring.forEach(([x, z], i) => (i ? g.lineTo(px(x), px(z)) : g.moveTo(px(x), px(z))))
  g.fill('evenodd')
  // blur: down to 96 px (≈2.75 m a pixel) and back up, smoothed both ways
  const small = document.createElement('canvas')
  small.width = small.height = 96
  const sg = small.getContext('2d')!
  sg.imageSmoothingQuality = 'high'
  sg.drawImage(c, 0, 0, 96, 96)
  const out = document.createElement('canvas')
  out.width = out.height = 256
  const og = out.getContext('2d')!
  og.imageSmoothingQuality = 'high'
  og.drawImage(small, 0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(out)
  tex.flipY = false
  tex.colorSpace = THREE.NoColorSpace
  return (kerbs = { tex, box: new THREE.Vector4(-REACH, -REACH, REACH * 2, REACH * 2) })
}

function Footpath() {
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(footpathPieces().map(shapeOf), { depth: BASE, bevelEnabled: false, curveSegments: 1 })
    g.rotateX(-Math.PI / 2)
    return g
  }, [])
  const mats = useMemo(() => {
    const top = texMat('rn-pavers', () => repeated(paverTex(), 1, 1), { rough: 0.9, ground: 'paver' })
    const side = groundMat(kerbTexture(), 'kerb', 0.75)
    return [top, side]
  }, [])
  useLayoutEffect(() => () => geo.dispose(), [geo])
  return <mesh geometry={geo} material={mats} receiveShadow />
}

/** A flat overlay on the footpath (a lawn, the gate walk), cut so it never spills onto the road. */
function Overlay({ poly, material, lift = 0.006 }: { poly: [number, number][]; material: THREE.Material; lift?: number }) {
  const geo = useMemo(() => {
    const g = new THREE.ShapeGeometry(onFootpath(poly).map(shapeOf))
    g.rotateX(-Math.PI / 2)
    return g
  }, [poly])
  useLayoutEffect(() => () => geo.dispose(), [geo])
  return <mesh geometry={geo} material={material} position={[0, BASE + lift, 0]} receiveShadow />
}

const discPoly = (x: number, z: number, r: number, n = 36): [number, number][] =>
  Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r, z + Math.sin((i / n) * Math.PI * 2) * r])

/** Centre dashes on two-way roads, zebra crossings where people cross. */
function Markings() {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const marks = useMemo(() => {
    const out: { x: number; z: number; w: number; l: number; a: number }[] = []
    const clear = (x: number, z: number, self: string) =>
      CIRCLES.every((c) => Math.hypot(x - c.x, z - c.z) > c.outer + 1.5) &&
      // not where another street crosses
      STREETS.every((s) => {
        if (s.id === self || s.id.split('-')[0] === self.split('-')[0]) return true
        for (let i = 1; i < s.pts.length; i++) {
          const [ax, az] = s.pts[i - 1]
          const [bx, bz] = s.pts[i]
          const vx = bx - ax
          const vz = bz - az
          const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)))
          if (Math.hypot(x - ax - vx * t, z - az - vz * t) < s.hw + 1.2) return false
        }
        return true
      })
    for (const s of STREETS) {
      if (!s.centre) continue
      for (let i = 1; i < s.pts.length; i++) {
        const [ax, az] = s.pts[i - 1]
        const [bx, bz] = s.pts[i]
        const l = Math.hypot(bx - ax, bz - az)
        const a = Math.atan2(bx - ax, bz - az)
        for (let d = 2; d < l - 1; d += 6) {
          const x = ax + ((bx - ax) * d) / l
          const z = az + ((bz - az) * d) / l
          if (Math.abs(x) > REACH - 4 || Math.abs(z) > REACH - 4) continue
          if (clear(x, z, s.id)) out.push({ x, z, w: 0.16, l: 3, a })
        }
      }
    }
    // zebra crossings: stripes across the carriageway, running with the traffic
    for (const [id, seg, t] of [
      ['srr-n', 2, 0.8],
      ['srr-s', 0, 0.17],
      ['avr-w', 0, 0.12],
      ['avr-w', 0, 0.55],
      ['avr-w', 0, 0.82],
      ['ash-s', 0, 0.3],
      ['ddu', 0, 0.3],
      ['hrs', 1, 0.45],
      ['avr-e', 0, 0.35],
    ] as const) {
      const k = kerb(id, seg, t, 'L')
      const hw = STREETS.find((s) => s.id === id)!.hw
      const a = Math.atan2(k.ux, k.uz)
      for (let o = 0.6; o < hw * 2 - 0.4; o += 1.05) out.push({ x: k.x - k.nx * o, z: k.z - k.nz * o, w: 0.55, l: 2.8, a })
    }
    return out
  }, [])
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0))
    const p = new THREE.Vector3()
    const sc = new THREE.Vector3()
    marks.forEach((k, i) => {
      // lie flat, then turn so the mark's length runs along its heading
      q.setFromEuler(new THREE.Euler(0, k.a, 0)).multiply(flat)
      m.compose(p.set(k.x, 0.012, k.z), q, sc.set(k.w, k.l, 1))
      ref.current.setMatrixAt(i, m)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [marks])
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), [])
  return <instancedMesh ref={ref} args={[geo, mat(C.ROAD_PAINT, { rough: 0.9, grade: false }), marks.length]} receiveShadow />
}

export function RoadNet() {
  const asphalt = texMat('rn-asphalt', () => repeated(asphaltTex(), (REACH * 2) / 10, (REACH * 2) / 10), { rough: 0.84, ground: 'asphalt', kerb: kerbMask() })
  const grass = texMat('rn-grass', () => repeated(grassTex(), 0.25, 0.25), { rough: 0.95 })
  const kota = mat(C.KOTA, { rough: 0.8, grade: false, surface: 'stone' })
  const gateWalk: [number, number][] = [
    [GATE_WALK.x - GATE_WALK.hw, GATE_WALK.z0],
    [GATE_WALK.x + GATE_WALK.hw, GATE_WALK.z0],
    [GATE_WALK.x + GATE_WALK.hw, GATE_WALK.z1],
    [GATE_WALK.x - GATE_WALK.hw, GATE_WALK.z1],
  ]
  return (
    <>
      <mesh geometry={new THREE.PlaneGeometry(1400, 1400)} material={mat('#B9AD8A', { grade: false })} position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      <mesh material={asphalt} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[REACH * 2, REACH * 2]} />
      </mesh>
      <Footpath />
      {LAWNS.map((l, i) => (
        <Overlay key={i} poly={l.poly} material={grass} />
      ))}
      <Overlay poly={PALACE_COMPOUND} material={grass} lift={0.004} />
      <Overlay poly={gateWalk} material={kota} lift={0.01} />
      {CIRCLES.map((c) => (
        <Overlay key={c.id} poly={discPoly(c.x, c.z, c.island - 0.05)} material={grass} />
      ))}
      <Overlay poly={discPoly(DG_ISLAND.x, DG_ISLAND.z, DG_ISLAND.r - 0.05)} material={kota} />
      <Markings />
    </>
  )
}
