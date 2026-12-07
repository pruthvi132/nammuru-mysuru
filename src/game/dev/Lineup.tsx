'use client'

// Dev only (/?lineup): every playable style in both bodies, facing the camera, for checking looks.
// ?lineup=dasara,filmmaker narrows it. Not reachable in a production build.

import { Suspense, useMemo, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Avatar, type AvatarState } from '../characters/Avatar'
import { PLAYABLE, hasGenders } from '../characters/roster'

function One({ id, x, z, turn }: { id: string; x: number; z: number; turn: number }) {
  const state = useRef<AvatarState>({ mode: 'idle', speed: 0, waveUntil: 0 })
  return (
    <group position={[x, 0, z]} rotation={[0, turn, 0]}>
      <Suspense fallback={null}>
        <Avatar id={id} state={state} />
      </Suspense>
    </group>
  )
}

export default function Lineup() {
  const only = useMemo(() => new URLSearchParams(location.search).get('lineup')?.split(',').filter(Boolean) ?? [], [])
  const ids = PLAYABLE.filter((c) => !only.length || only.includes(c.id)).flatMap((c) => (hasGenders(c.id) ? [`${c.id}:m`, `${c.id}:f`] : [c.id]))
  const cols = Math.min(ids.length, Number(new URLSearchParams(location.search).get('cols') ?? 10))
  // &turn=3.14 shows their backs, &turn=1.57 their sides
  const turn = Number(new URLSearchParams(location.search).get('turn') ?? 0)
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#cfc6b4' }}>
      <Canvas shadows camera={{ position: [0, 1.5, Math.max(7.5, cols * 0.72)], fov: 34 }}>
        <ambientLight intensity={1.1} />
        <directionalLight position={[3, 6, 5]} intensity={2.2} castShadow />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial color="#d9d0bd" />
        </mesh>
        {ids.map((id, i) => (
          <One key={id} id={id} turn={turn} x={((i % cols) - (cols - 1) / 2) * 0.95} z={-Math.floor(i / cols) * 2.2} />
        ))}
        <OrbitControls target={[0, 1.0, -Math.floor((ids.length - 1) / cols) * 1.1]} />
      </Canvas>
      <div style={{ position: 'fixed', left: 12, bottom: 10, font: '12px sans-serif', color: '#333' }}>{ids.join('  ')}</div>
    </div>
  )
}
