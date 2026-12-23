'use client'

import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { EffectPass, ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { C } from '@/lib/palette'
import { useMemo } from 'react'
import { flag, isTouch, profile, showQualityDebug, useDebugToggles, useQuality } from '../device'
import { Grade, Sanitize, SunShafts } from './grade'
import { SUN_DIR } from './Lighting'
import { lookAt } from './daylight'
import { daylight, useClock } from './time'

// design.md §7.2 — AO grounds everything; bloom only catches true light
// sources (high threshold); ACES; a light warm grade and vignette.
export function Effects() {
  const ao = profile(useQuality((s) => s.level)).ao
  const lite = useQuality((s) => s.lite)
  const post = flag('post')
  const t = useDebugToggles()
  const dbg = showQualityDebug
  const grade = useMemo(() => new Grade(), [])
  const camera = useThree((s) => s.camera)
  // its own pass (not merged with the bloom's), so the bloom reads the cleaned frame
  const sanitize = useMemo(() => new EffectPass(camera, new Sanitize()), [camera])
  // sun shafts when the sun is low (morning and golden hour), on computers only; switched on and off with the hour
  const lowSun = useClock((s) => {
    const l = lookAt(s.hour)
    return l.hazeGlow > 0.55 && l.night < 0.6
  })
  const shafts = useMemo(() => new SunShafts(), [])
  const rays = lowSun && !isTouch && post !== 'norays'
  // lite quality (slow phones) skips the whole chain; Game's LiteTone has the renderer tone-map instead
  if (post === 'off' || lite) return null
  return (
    <>
      <EffectComposer multisampling={0} enableNormalPass={false}>
        {/* AO grounds the whole look; only the lowest adaptive step drops it */}
        {ao ? <N8AO aoRadius={2.2} intensity={2.4} distanceFalloff={1.2} color={C.SHADOW_TINT} quality={ao} halfRes /> : <></>}
        <primitive object={sanitize} />
        {rays ? <primitive object={shafts} /> : <></>}
        {post === 'nobloom' || (dbg && !t.bloom) ? <></> : <Bloom luminanceThreshold={2.6} luminanceSmoothing={0.2} intensity={0.45} mipmapBlur />}
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <primitive object={grade} />
        <Vignette offset={0.32} darkness={0.42} />
        {/* phones render at 2x, which already smooths edges; SMAA is a desktop cost */}
        {post === 'nosmaa' || (isTouch && post !== 'smaa') ? <></> : <SMAA />}
      </EffectComposer>
      {rays && <SunForShafts shafts={shafts} />}
    </>
  )
}

const _fwd = new THREE.Vector3()
const _sun = new THREE.Vector3()

/** Puts the shafts' sun where it is on screen, and fades them unless you look toward a low sun. */
function SunForShafts({ shafts }: { shafts: SunShafts }) {
  useFrame(({ camera }) => {
    const u = shafts.uniforms
    camera.getWorldDirection(_fwd)
    const facing = THREE.MathUtils.smoothstep(_fwd.dot(SUN_DIR), 0.2, 0.7)
    const low = THREE.MathUtils.smoothstep(daylight.look.hazeGlow, 0.55, 0.95) * (1 - daylight.look.night)
    _sun.copy(camera.position).addScaledVector(SUN_DIR, 1000).project(camera)
    u.get('sunUv')!.value.set(_sun.x * 0.5 + 0.5, _sun.y * 0.5 + 0.5)
    u.get('strength')!.value = 1.6 * facing * low
    u.get('sunColor')!.value.set(daylight.look.sun)
  })
  return null
}
