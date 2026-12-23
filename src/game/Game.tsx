'use client'

import './districts' // registers every built district (must load first)
import * as THREE from 'three'
import './scene/atmosphere' // the city's haze and street-lamp light, patched into three.js before anything compiles
import { Suspense, useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Lighting } from './scene/Lighting'
import { CityLamps } from './scene/CityLamps'
import { daylight } from './scene/time'
import { Clouds, SkyDome } from './scene/Sky'
import { Effects } from './scene/Effects'
import { DistrictWorld } from './world/DistrictWorld'
import { PortalController } from './world/PortalController'
import { PortalPicker } from './hud/PortalPicker'
import { Travel } from './hud/Travel'
import { Player } from './player/Player'
import { People } from './people/People'
import { requestLook } from './player/input'
import { HUD } from './hud/HUD'
import { Intro } from './hud/Intro'
import { Create } from './hud/Create'
import { Pause } from './hud/Pause'
import { YouCard, Toast } from './hud/YouCard'
import { StatusEditor } from './hud/StatusEditor'
import { ConnectArrival, Connections } from './hud/Connections'
import { Invites } from './hud/Invites'
import { ProfilePanel } from './hud/YouPanel'
import { Session } from './Session'
import { Net } from './net/Net'
import { LiveElsewhere } from './hud/LiveElsewhere'
import { Interaction } from './hud/Interaction'
import { Search } from './hud/Search'
import { Tracker } from './hud/Tracker'
import { Trail } from './world/Trail'
import { RouteLine } from './map/RouteLine'
import { RouteBanner } from './hud/RouteBanner'
import { AudioDirector } from './audio/AudioDirector'
import { startNammuru } from './nammuru/platform'
import { NammuruDock, NammuruPanels, StoryCard } from './nammuru/ui'
import { PassportWatcher, StampToast } from './hud/Passport'
import { PortraitStudio } from './hud/Portraits'
import { useGame } from './store'
import { isTablet, isTouch, profile, showQualityDebug, useDebugToggles, useQuality, type DebugToggles } from './device'
import { FrameGraph, RenderStats } from './hud/FrameGraph'
import { PerformanceMonitor } from '@react-three/drei'
import { TouchControls } from './hud/TouchControls'

function Ready() {
  const setReady = useGame((s) => s.setReady)
  useEffect(() => {
    // give the merged city a frame to upload before revealing the CTA
    const id = requestAnimationFrame(() => setReady())
    return () => cancelAnimationFrame(id)
  }, [setReady])
  return null
}

export default function Game() {
  // the hosted build's sign-in, residents, live city and talk (no-op on the Next.js site)
  useEffect(() => void startNammuru(), [])
  const level = useQuality((s) => s.level)
  const lite = useQuality((s) => s.lite)
  const step = useQuality((s) => s.step)
  return (
    <div
      className="game-root"
      onMouseDown={(e) => {
        // only the world's canvas grabs the mouse: HUD buttons, and the maps (canvases too), must stay clickable
        if (!isTouch && e.target instanceof HTMLCanvasElement && e.target === e.currentTarget.querySelector('canvas') && useGame.getState().phase === 'play') requestLook(true)
      }}
    >
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        flat
        dpr={profile(level, lite).dpr}
        gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
        camera={{ fov: 56, near: 0.2, far: 1200, position: [40, 16, 30] }}
      >
        {/* starting colours of the hour; Lighting keeps them moving with the clock */}
        <color attach="background" args={[daylight.look.fog]} />
        <fog attach="fog" args={[daylight.look.fog, 85, 430]} />
        {/* adaptive quality: step down if this device can't hold ~45fps, back up when it can */}
        {showQualityDebug && <RenderStats />}
        <PerformanceMonitor
          bounds={() => [32, 55]}
          flipflops={2}
          onDecline={() => {
            // the lite floor only counts slowness while walking, a few seconds in (loading and the first shaders stutter anywhere)
            const g = useGame.getState()
            step(-1, g.phase === 'play' && performance.now() - g.enteredAt > 6000)
          }}
          onIncline={() => step(1)}
          onFallback={() => useQuality.getState().lock()}
          onChange={({ fps }) => useQuality.getState().setFps(Math.round(fps))}
        />
        <Suspense fallback={null}>
          <SkyDome />
          <Clouds />
          <Lighting />
          <CityLamps />
          <DistrictWorld />
          <PortalController />
          <Player />
          <People />
          <Trail />
          <RouteLine />
          <AudioDirector />
          <Effects />
          <LiteTone />
          <Ready />
        </Suspense>
      </Canvas>
      <HUD />
      {showQualityDebug && <QualityDebug />}
      <TouchControls />
      <Interaction />
      <Tracker />
      <RouteBanner />
      <StoryCard />
      <PassportWatcher />
      <StampToast />
      <PortraitStudio />
      <NammuruDock />
      <NammuruPanels />
      <Search />
      <PortalPicker />
      <Travel />
      <YouCard />
      <LiveElsewhere />
      <StatusEditor />
      <Connections />
      <ConnectArrival />
      <Invites />
      <ProfilePanel />
      <Create />
      <Pause />
      <Toast />
      <Session />
      <Net />
      <Intro />
    </div>
  )
}

/**
 * Lite quality has no post-processing, so the renderer does the tone mapping the effect chain did (ACES), and
 * every material is rebuilt once for it. Without this the city would come out flat and too bright.
 */
function LiteTone() {
  const lite = useQuality((s) => s.lite)
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    if (!lite) return
    gl.toneMapping = THREE.ACESFilmicToneMapping
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material
      for (const x of Array.isArray(m) ? m : m ? [m] : []) x.needsUpdate = true
    })
  }, [lite, gl, scene])
  return null
}

function QualityDebug() {
  const level = useQuality((s) => s.level)
  const lite = useQuality((s) => s.lite)
  const locked = useQuality((s) => s.locked)
  const p = profile(level, lite)
  const t = useDebugToggles()
  const keys: [keyof DebugToggles, string][] = [
    ['shadows', 'SHADOWS'],
    ['bloom', 'BLOOM'],
  ]
  return (
    <div className="quality-debug">
      <div className="qd-toggles">
        {keys.map(([k, label]) => (
          <button key={k} className={t[k] ? 'on' : ''} onClick={() => t.toggle(k)} onTouchStart={(e) => e.stopPropagation()}>
            {label}
          </button>
        ))}
      </div>
      {isTablet ? 'TABLET' : isTouch ? 'PHONE' : 'DESKTOP'} · {lite ? 'LITE' : `Q${level}`} · DPR {p.dpr.toFixed(2)}/{typeof window !== 'undefined' ? window.devicePixelRatio : 1} · {typeof window !== 'undefined' ? ((window.innerWidth * window.innerHeight * p.dpr * p.dpr) / 1e6).toFixed(1) : 0}MP · AO {p.ao ?? 'off'}{locked ? ' · LOCKED' : ''}
      <FrameGraph />
    </div>
  )
}
