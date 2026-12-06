'use client'

import dynamic from 'next/dynamic'
import { useEffect } from 'react'
import { SITE_URL } from '@/lib/site'

// WebGL world is client-only. Until it loads, the boot screen shows the intro's title in the same spot,
// so it reads as one screen; it's also the page's text for search engines (the game itself is a canvas).
const Game = dynamic(() => import('@/game/Game'), {
  ssr: false,
  loading: () => (
    <div className="boot">
      <div className="intro-title">
        <div className="intro-kicker">NAMMURU</div>
        <h1>MYSURU</h1>
        <p className="intro-kn" lang="kn">ನಮ್ಮೂರು ಮೈಸೂರು</p>
        <p>Walk the palace city. Meet the people who build it.</p>
      </div>
    </div>
  ),
})

/**
 * A production build opened on another *.vercel.app address (the team's …-projects.vercel.app one sits behind
 * Vercel's login, so the page can't reach its own server there): go to the public address instead.
 */
function useCanonicalHost() {
  useEffect(() => {
    const home = new URL(SITE_URL)
    const host = window.location.hostname
    if (process.env.NEXT_PUBLIC_VERCEL_ENV !== 'production' || host === home.hostname) return
    if (!host.endsWith('.vercel.app') || host.startsWith('admin.')) return
    window.location.replace(home.origin + window.location.pathname + window.location.search + window.location.hash)
  }, [])
}

export default function GameClient() {
  useCanonicalHost()
  return <Game />
}
