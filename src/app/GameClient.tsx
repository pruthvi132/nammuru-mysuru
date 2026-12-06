'use client'

import dynamic from 'next/dynamic'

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

export default function GameClient() {
  return <Game />
}
