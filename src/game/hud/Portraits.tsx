'use client'

import * as THREE from 'three'
import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { create } from 'zustand'
import { Avatar, type AvatarState } from '../characters/Avatar'
import { useQuality } from '../device'
import { getCharacter } from '../characters/roster'

// Passport photos of the characters: head and shoulders against a pale studio backdrop, taken from the real 3D
// model. One small hidden canvas takes them one at a time, on request, and each look is photographed once a visit.

const W = 240
const H = 300
const BACKDROP = '#D9E1E6'
/** Where the camera stands and what it looks at, per rig: the robot is built differently from the people. */
const FRAME = {
  modular: { pos: [0, 1.58, 2.35] as const, look: 1.52 },
  robot: { pos: [0, 1.35, 4.6] as const, look: 1.15 },
}

type Portraits = { urls: Record<string, string>; queue: string[]; failed: Record<string, true> }
const usePortraits = create<Portraits>(() => ({ urls: {}, queue: [], failed: {} }))

/** The photo for a character style, or null while it's being taken (or on a phone in lite mode, never). */
export function usePortrait(character: string): string | null {
  const url = usePortraits((s) => s.urls[character])
  const lite = useQuality((s) => s.lite)
  useEffect(() => {
    if (url || lite) return
    const s = usePortraits.getState()
    if (s.failed[character] || s.queue.includes(character)) return
    usePortraits.setState({ queue: [...s.queue, character] })
  }, [character, url, lite])
  return url ?? null
}

/** The photo for a character style, taking it if need be; null if it can't be taken here (lite mode, or it failed). */
export function portraitFor(character: string): Promise<string | null> {
  const s = usePortraits.getState()
  if (s.urls[character]) return Promise.resolve(s.urls[character])
  if (useQuality.getState().lite || s.failed[character]) return Promise.resolve(null)
  if (!s.queue.includes(character)) usePortraits.setState({ queue: [...s.queue, character] })
  return new Promise((resolve) => {
    const stop = usePortraits.subscribe((n) => {
      if (n.urls[character]) {
        stop()
        resolve(n.urls[character])
      } else if (n.failed[character]) {
        stop()
        resolve(null)
      }
    })
  })
}

/** Waits for the model, lets it settle into its idle pose for a few frames, then keeps the picture. */
function Shot({ id }: { id: string }) {
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  const frames = useRef(0)
  const done = useRef(false)
  useEffect(() => {
    const f = FRAME[getCharacter(id).rig]
    camera.position.set(f.pos[0], f.pos[1], f.pos[2])
    camera.lookAt(0, f.look, 0)
  }, [camera, id])
  useFrame(() => {
    if (done.current || ++frames.current < 10) return
    done.current = true
    const url = gl.domElement.toDataURL('image/jpeg', 0.9)
    const s = usePortraits.getState()
    usePortraits.setState({ urls: { ...s.urls, [id]: url }, queue: s.queue.filter((q) => q !== id) })
  })
  return null
}

function Sitter({ id }: { id: string }) {
  const state = useRef<AvatarState>({ mode: 'idle', speed: 0, waveUntil: 0 })
  return <Avatar id={id} state={state} />
}

/** The booth: mounted once, renders only while there's someone in the queue. */
export function PortraitStudio() {
  const id = usePortraits((s) => s.queue[0])
  // a look that never finishes loading shouldn't block the queue
  useEffect(() => {
    if (!id) return
    const t = window.setTimeout(() => {
      const s = usePortraits.getState()
      if (s.urls[id]) return
      usePortraits.setState({ queue: s.queue.filter((q) => q !== id), failed: { ...s.failed, [id]: true } })
    }, 20000)
    return () => clearTimeout(t)
  }, [id])
  if (!id) return null
  return (
    <div className="portrait-studio" aria-hidden>
      <Canvas
        key={id}
        dpr={1}
        flat={false}
        gl={{ preserveDrawingBuffer: true, antialias: true, alpha: false, toneMapping: THREE.ACESFilmicToneMapping }}
        camera={{ fov: 20, near: 0.1, far: 20, position: [0, 1.58, 2.35] }}
        style={{ width: W, height: H }}
        frameloop="always"
      >
        <color attach="background" args={[BACKDROP]} />
        <hemisphereLight args={['#FFF6E5', '#8A7A6A', 1.6]} />
        <directionalLight position={[1.2, 2.4, 2.6]} intensity={2.2} />
        <directionalLight position={[-2, 1.8, 1]} intensity={0.7} color="#CFE0FF" />
        <Suspense fallback={null}>
          <Sitter id={id} />
          <Shot id={id} />
        </Suspense>
      </Canvas>
    </div>
  )
}
