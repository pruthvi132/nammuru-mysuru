'use client'

import * as THREE from 'three'
import { useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGame } from '../store'
import { lampMat, lights, sodiumMat } from '../materials'
import { LAMP_SLOTS, lampCol, lampPos } from './atmosphere'

// Which street lamps light the city right now: every lamp head in the district is found once it's built (the
// sodium heads on the poles, the warm bulbs in shops and stalls), and each frame the ones nearest the camera take
// the light slots (atmosphere.ts). Lamps fade out with distance before they lose their slot, so nothing pops.

type Lamp = { x: number; y: number; z: number; reach: number; r: number; g: number; b: number }

const SODIUM = new THREE.Color('#FFA457')
const WARM = new THREE.Color('#FFC98E')
/** Brightness at the lamp: a pole's pool reads about half as bright as daylight on the road beneath it. */
const SODIUM_I = 20
const WARM_I = 3.2
/** Lamps start fading at this distance from the camera and are gone by FADE_END. */
const FADE_START = 42
const FADE_END = 62

let found: Lamp[] = []
/** Slot 0's reach between renders: the render hooks switch it off for other scenes and back on for ours. */
let held = 0

function scan(scene: THREE.Scene) {
  const out: Lamp[] = []
  const sodium = sodiumMat()
  const warm = lampMat()
  const p = new THREE.Vector3()
  scene.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || (m.material !== sodium && m.material !== warm)) return
    m.geometry.boundingSphere ?? m.geometry.computeBoundingSphere()
    // festival bulbs and tiny indicator lights don't light the street
    if (m.geometry.boundingSphere!.radius * m.matrixWorld.getMaxScaleOnAxis() < 0.12) return
    p.setFromMatrixPosition(m.matrixWorld)
    const s = m.material === sodium
    const c = s ? SODIUM : WARM
    const i = s ? SODIUM_I : WARM_I
    out.push({ x: p.x, y: p.y - 0.15, z: p.z, reach: s ? 15 : 8, r: c.r * i, g: c.g * i, b: c.b * i })
  })
  found = out
}

const order: { l: Lamp; d: number }[] = []

export function CityLamps() {
  const scene = useThree((s) => s.scene)
  const district = useGame((s) => s.district)

  // the district builds (and StaticMerge bakes it) over the first moments after it mounts
  useEffect(() => {
    found = []
    const t = [400, 1500, 4000].map((ms) => setTimeout(() => scan(scene), ms))
    return () => t.forEach(clearTimeout)
  }, [scene, district])

  // only this scene gets lamp light (the portrait studio and the reflections bake share the same shaders)
  useEffect(() => {
    scene.onBeforeRender = () => {
      lampPos[3] = held
    }
    scene.onAfterRender = () => {
      lampPos[3] = 0
    }
    return () => {
      scene.onBeforeRender = () => {}
      scene.onAfterRender = () => {}
      lampPos[3] = 0
    }
  }, [scene])

  useFrame(({ camera }) => {
    const k = lights.value
    // the heads themselves: the brightest things on the street at night (they bloom)
    lampMat().emissiveIntensity = k * 7
    sodiumMat().emissiveIntensity = k * 9
    if (k <= 0 || !found.length) {
      lampPos.fill(0)
      held = 0
      return
    }
    const cx = camera.position.x
    const cz = camera.position.z
    order.length = 0
    for (const l of found) {
      const d = Math.hypot(l.x - cx, l.z - cz)
      if (d < FADE_END) order.push({ l, d })
    }
    order.sort((a, b) => a.d - b.d)
    for (let i = 0; i < LAMP_SLOTS; i++) {
      const e = order[i]
      if (!e) {
        lampPos[i * 4 + 3] = 0
        continue
      }
      const fade = k * (1 - THREE.MathUtils.smoothstep(e.d, FADE_START, FADE_END))
      lampPos[i * 4] = e.l.x
      lampPos[i * 4 + 1] = e.l.y
      lampPos[i * 4 + 2] = e.l.z
      // slot 0 must stay "on" while any slot is: the shader skips everything when its reach is 0
      lampPos[i * 4 + 3] = i === 0 ? e.l.reach : fade > 0.002 ? e.l.reach : 0
      lampCol[i * 3] = e.l.r * fade
      lampCol[i * 3 + 1] = e.l.g * fade
      lampCol[i * 3 + 2] = e.l.b * fade
    }
    held = lampPos[3]
  })

  return null
}
