'use client'

import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { EffectPass, ToneMappingMode } from 'postprocessing'
import { useThree } from '@react-three/fiber'
import { C } from '@/lib/palette'
import { useMemo } from 'react'
import { flag, isTouch, profile, showQualityDebug, useDebugToggles, useQuality } from '../device'
import { Grade, Sanitize } from './grade'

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
  // lite quality (slow phones) skips the whole chain; Game's LiteTone has the renderer tone-map instead
  if (post === 'off' || lite) return null
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {/* AO grounds the whole look; only the lowest adaptive step drops it */}
      {ao ? <N8AO aoRadius={2.2} intensity={2.4} distanceFalloff={1.2} color={C.SHADOW_TINT} quality={ao} halfRes /> : <></>}
      <primitive object={sanitize} />
      {post === 'nobloom' || (dbg && !t.bloom) ? <></> : <Bloom luminanceThreshold={2.6} luminanceSmoothing={0.2} intensity={0.45} mipmapBlur />}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <primitive object={grade} />
      <Vignette offset={0.32} darkness={0.42} />
      {/* phones render at 2x, which already smooths edges; SMAA is a desktop cost */}
      {post === 'nosmaa' || (isTouch && post !== 'smaa') ? <></> : <SMAA />}
    </EffectComposer>
  )
}
