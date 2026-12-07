'use client'

import { useEffect, useState } from 'react'
import { useGame } from '../store'
import { player } from '../people/bodies'
import { useDirectory } from '../people/directory'
import { STAMPABLE, placesHere, syncPassport, usePassport } from '../passport'
import { openPanel, useNammuru } from '../nammuru/platform'
import { isTyping } from '../player/input'
import { isTouch } from '../device'
import { sfx } from '../audio/sfx'
import type { DistrictId } from '../districts/registry'
import type { Place } from '../nammuru/places'
import { stampTilt, stampURL } from '../stampArt'

/** How long you stand at a place before it's stamped: long enough to have looked, short enough not to wait. */
const DWELL = 2000

/** Watches where you are and stamps the guide place you're standing at; P opens the passport. */
export function PassportWatcher() {
  const meId = useDirectory((s) => s.me?.id)
  useEffect(() => {
    if (meId) void syncPassport()
  }, [meId])

  useEffect(() => {
    let at: string | null = null
    let since = 0
    const t = window.setInterval(() => {
      const g = useGame.getState()
      if (g.phase !== 'play' || g.travel) return void (at = null)
      const stamps = usePassport.getState().stamps
      const p = placesHere(g.district as DistrictId, g.landmark, player.pos).find((x) => !stamps[x.id])
      if (!p) return void (at = null)
      if (at !== p.id) {
        at = p.id
        since = performance.now()
        return
      }
      if (performance.now() - since >= DWELL && usePassport.getState().stamp(p.id)) {
        sfx.stamp()
        at = null
      }
    }, 400)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyP' || e.repeat || isTyping(e)) return
      const g = useGame.getState()
      if (g.phase !== 'play' || g.paused) return
      openPanel(useNammuru.getState().panel === 'passport' ? null : 'passport')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return null
}

/** A place's ink stamp, as it sits on the page (tilted its own way). */
export function StampImg({ p, at, className }: { p: Place; at: number; className?: string }) {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    stampURL(p, at)
      .then((u) => live && setSrc(u))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [p, at])
  const style = { transform: `rotate(${stampTilt(p.id)}rad)` }
  return src ? <img className={className} src={src} alt={`${p.name ?? p.label} stamp`} style={style} draggable={false} /> : <span className={className} style={style} />
}

/** The stamp coming down: the place, how many you have, and the way to the passport. */
export function StampToast() {
  const fresh = usePassport((s) => s.fresh)
  const count = usePassport((s) => Object.keys(s.stamps).length)
  const phase = useGame((s) => s.phase)
  const [shown, setShown] = useState<{ id: string; at: number } | null>(null)
  useEffect(() => {
    if (!fresh) return
    setShown(fresh)
    const t = window.setTimeout(() => setShown(null), 5200)
    return () => clearTimeout(t)
  }, [fresh])
  const p = shown ? STAMPABLE.find((x) => x.id === shown.id) : null
  if (!p || phase !== 'play') return null
  return (
    <button
      key={shown!.at}
      className="stamp-toast slant"
      onClick={() => {
        setShown(null)
        openPanel('passport')
      }}
    >
      <span className="unslant stamp-toast-in">
        <span className="stamp-toast-mark" aria-hidden>
          <StampImg p={p} at={shown!.at} className="stamp-toast-img" />
        </span>
        <span className="stamp-toast-text">
          <em>
            STAMPED · {count} OF {STAMPABLE.length}
          </em>
          <b>{p.name ?? p.label}</b>
          <small>{isTouch ? 'TAP TO SEE YOUR PASSPORT' : 'P · YOUR PASSPORT'}</small>
        </span>
      </span>
    </button>
  )
}
