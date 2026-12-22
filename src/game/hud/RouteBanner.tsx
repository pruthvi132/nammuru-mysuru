'use client'

import { useGame } from '../store'
import { metres, minutesFor, nextTurn, useRoute } from '../map/route'

const ARROW = { left: '↰', right: '↱', straight: '↑' } as const

/** The top of the screen while you have directions: where to, how far, and the next turn. */
export function RouteBanner() {
  const phase = useGame((s) => s.phase)
  const tracking = useGame((s) => !!s.trackId)
  const dest = useRoute((s) => s.dest)
  const path = useRoute((s) => s.path)
  const left = useRoute((s) => s.left)
  const arrived = useRoute((s) => s.arrived)
  if (phase !== 'play' || tracking) return null

  if (!dest && arrived)
    return (
      <div className="route-banner route-banner--there" role="status">
        <span className="route-turn">✓</span>
        <span className="route-body">
          <span className="route-next">YOU’RE THERE</span>
          <span className="route-to">{arrived}</span>
        </span>
      </div>
    )
  if (!dest) return null

  const turn = path.length > 1 ? nextTurn(path) : null
  const next = !turn ? 'FINDING THE WAY…' : turn.dir === 'straight' ? 'STRAIGHT ON' : `TURN ${turn.dir.toUpperCase()} IN ${metres(turn.inM)}`
  return (
    <div className="route-banner" role="status">
      <span className="route-turn" aria-hidden>
        {ARROW[turn?.dir ?? 'straight']}
      </span>
      <span className="route-body">
        <span className="route-next">{next}</span>
        <span className="route-to">
          TO {dest.label}
          {left > 0 && ` · ${metres(left)} · ${minutesFor(left)} MIN WALK`}
        </span>
      </span>
      <button className="route-x" onClick={() => useRoute.getState().clear()} aria-label="Stop directions">
        ✕
      </button>
    </div>
  )
}
