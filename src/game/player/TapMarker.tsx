'use client'

import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { active } from '../districts/active'
import { tapGoal } from './input'

/** Where a tap sent you: a tan ring on the ground that breathes until you get there. */
export function TapMarker() {
  const ref = useRef<THREE.Mesh>(null!)
  const geo = useMemo(() => new THREE.RingGeometry(0.3, 0.42, 32).rotateX(-Math.PI / 2), [])
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#C99263', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }),
    [],
  )
  useFrame(({ clock }) => {
    const m = ref.current
    m.visible = tapGoal.on
    if (!tapGoal.on) return
    m.position.set(tapGoal.x, active.def.ground(tapGoal.x, tapGoal.z) + 0.05, tapGoal.z)
    const k = 1 + Math.sin(clock.elapsedTime * 6) * 0.12
    m.scale.set(k, 1, k)
  })
  return <mesh ref={ref} geometry={geo} material={mat} visible={false} renderOrder={2} />
}
