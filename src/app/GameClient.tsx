'use client'

import dynamic from 'next/dynamic'
import { useEffect } from 'react'
import { SITE_URL } from '@/lib/site'
import { LoaderLogo } from '@/game/hud/Logo'

// WebGL world is client-only. Until it loads, the boot screen shows the intro's title in the same spot,
// so it reads as one screen; it's also the page's text for search engines (the game itself is a canvas).
const Game = dynamic(() => import('@/game/Game'), {
  ssr: false,
  loading: () => (
    <div className="boot">
      <div className="intro-title">
        <div className="intro-kicker">NAMMA</div>
        <h1>MYSURU</h1>
        <p className="intro-kn" lang="kn">ನಮ್ಮ ಮೈಸೂರು</p>
        <p>Walk Mysuru before you arrive. Meet who’s here when you do.</p>
      </div>
      {/* the same loading row the title screen shows, its palace lighting up on a loop until there's progress */}
      <div className="intro-cta">
        <div className="loader-row">
          <LoaderLogo pulse />
          <div className="loader slant">
            <span className="unslant loader-label">LOADING THE CITY</span>
          </div>
        </div>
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

// dev only: /?lineup shows every avatar style side by side
const Lineup = process.env.NODE_ENV === 'production' ? null : dynamic(() => import('@/game/dev/Lineup'), { ssr: false })

export default function GameClient() {
  useCanonicalHost()
  if (Lineup && typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('lineup')) return <Lineup />
  return <Game />
}
