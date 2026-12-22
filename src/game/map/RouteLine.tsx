'use client'

import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { active } from '../districts/active'
import { player } from '../people/bodies'
import { findPath } from '../nav'
import { useGame } from '../store'
import { pathLength, useRoute } from './route'

const WIDTH = 0.62
const STEP = 0.5
const ARRIVE = 2.2

/** Blue chevrons pointing the way, drawn once. */
function chevronTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const g = c.getContext('2d')!
  g.fillStyle = '#2F7FE0'
  g.fillRect(0, 0, 64, 64)
  g.strokeStyle = '#FFFFFF'
  g.lineWidth = 9
  g.lineCap = 'round'
  g.lineJoin = 'round'
  g.beginPath()
  g.moveTo(16, 42)
  g.lineTo(32, 24)
  g.lineTo(48, 42)
  g.stroke()
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** The path resampled every half metre, as a flat ribbon just above whatever ground it crosses. */
function ribbon(path: [number, number][]) {
  const pts: [number, number, number][] = [] // x, z, distance along
  let along = 0
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i]
    const [bx, bz] = path[i + 1]
    const len = Math.hypot(bx - ax, bz - az)
    const n = Math.max(1, Math.ceil(len / STEP))
    for (let k = 0; k < n; k++) pts.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, along + (len * k) / n])
    along += len
  }
  const last = path[path.length - 1]
  pts.push([last[0], last[1], along])
  // start a little ahead of your feet so the line doesn't sit under you
  const from = pts.findIndex((p) => p[2] > 0.7)
  const use = from < 0 ? pts.slice(-2) : pts.slice(Math.max(0, from - 1))
  const pos = new Float32Array(use.length * 6)
  const uv = new Float32Array(use.length * 4)
  const idx: number[] = []
  for (let i = 0; i < use.length; i++) {
    const [x, z, d] = use[i]
    const a = use[Math.max(0, i - 1)]
    const b = use[Math.min(use.length - 1, i + 1)]
    let dx = b[0] - a[0]
    let dz = b[1] - a[1]
    const l = Math.hypot(dx, dz) || 1
    dx /= l
    dz /= l
    // left of the direction of travel (north-up: x right, z down)
    const nx = dz * (WIDTH / 2)
    const nz = -dx * (WIDTH / 2)
    const y = active.def.ground(x, z) + 0.05
    pos.set([x + nx, y, z + nz, x - nx, y, z - nz], i * 6)
    uv.set([0, d / WIDTH, 1, d / WIDTH], i * 4)
    if (i) idx.push((i - 1) * 2, i * 2, (i - 1) * 2 + 1, (i - 1) * 2 + 1, i * 2, i * 2 + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

/**
 * DIRECTIONS on the street: keeps the walk to your destination fresh as you move (so a wrong turn just re-routes),
 * lays it on the road as a line of chevrons, and says when you're there.
 */
export function RouteLine() {
  const mesh = useRef<THREE.Mesh>(null!)
  const tex = useMemo(chevronTexture, [])
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        side: THREE.DoubleSide,
      }),
    [tex],
  )
  const last = useRef(0)
  const district = useGame((s) => s.district)

  // a new part of the city: the old directions don't apply
  useEffect(() => {
    const d = useRoute.getState().dest
    if (d && d.district !== district) useRoute.getState().clear()
  }, [district])

  useEffect(
    () => () => {
      mesh.current?.geometry.dispose()
      mat.dispose()
      tex.dispose()
    },
    [mat, tex],
  )

  useFrame((state, dt) => {
    tex.offset.y -= dt * 1.6
    const { dest } = useRoute.getState()
    const m = mesh.current
    if (!dest || !player.pos || dest.district !== active.def.id) {
      m.visible = false
      return
    }
    const now = state.clock.elapsedTime
    if (now - last.current < 0.25 && m.visible) return
    last.current = now
    const p = player.pos
    if (Math.hypot(dest.x - p.x, dest.z - p.z) < ARRIVE) {
      useRoute.setState({ dest: null, path: [], left: 0, arrived: dest.label })
      setTimeout(() => {
        if (useRoute.getState().arrived === dest.label) useRoute.setState({ arrived: null })
      }, 3500)
      m.visible = false
      return
    }
    const path = findPath(p.x, p.z, dest.x, dest.z)
    if (!path) return
    path[0] = [p.x, p.z]
    path.push([dest.x, dest.z])
    useRoute.setState({ path, left: pathLength(path) })
    const old = m.geometry
    m.geometry = ribbon(path)
    old.dispose()
    m.visible = true
  })

  return <mesh ref={mesh} material={mat} visible={false} renderOrder={2} frustumCulled={false} />
}
