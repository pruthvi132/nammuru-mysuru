'use client'

import { useGame } from '../store'
import { districtInfo } from '../districts/registry'
import { ConnectHud } from './Connections'
import { InvitesHud } from './Invites'
import { Missions } from './Missions'
import { clockHeld, holdClock, useClock } from '../scene/time'
import { forceLights } from '../scene/illumination'
import { clockText, phaseAt } from '../scene/daylight'
import { HOSTED } from '@/lib/hosting'
import { lightsLabel, untilLights } from '../nammuru/ui'
import { MiniMap } from './MiniMap'

function Keycap({ k, wide }: { k: string; wide?: boolean }) {
  return <span className={`keycap${wide ? ' keycap--wide' : ''}`}>{k}</span>
}

/** In-game HUD (design.md §10.4) — minimal; the world is the hero. */
export function HUD() {
  const phase = useGame((s) => s.phase)
  const landmark = useGame((s) => s.landmark)
  const locked = useGame((s) => s.pointerLocked)
  const talking = useGame((s) => !!s.openId || s.searchOpen || s.paused || s.connectOpen || s.invitesOpen || s.profileOpen)
  const district = useGame((s) => s.district)
  const info = districtInfo(district)
  // Mysuru's time, the same clock the light runs on
  const hour = useClock((s) => s.hour)

  if (phase !== 'play') return null

  return (
    <div className="hud">
      <div className="hud-location">
        <div className="slant panel">
          <div className="unslant">
            <div className="hud-city">MYSURU</div>
            <div className={`hud-district${info.title.length > 11 ? ' hud-district--long' : ''}`}>{info.title}</div>
          </div>
        </div>
        <div key={landmark} className="slant hud-landmark">
          <span className="unslant">{landmark}</span>
        </div>
        <Missions />
      </div>

      <div className="hud-status">
        <div className="hud-find-row">
          {!HOSTED && <InvitesHud />}
          {!HOSTED && <ConnectHud />}
          <button className="slant hud-find" onClick={() => useGame.getState().setSearch(true)}>
            <span className="unslant">
              <span className="find-glass" /> <span className="hud-find-label">FIND SOMEONE</span> <span className="keycap">F</span>
            </span>
          </button>
        </div>
        {clockHeld() ? (
          <button
            className="slant hud-weather hud-weather--held"
            title="You picked this moment. Click to go back to Mysuru’s real time."
            onClick={() => {
              holdClock(null)
              forceLights(false)
            }}
          >
            <span className="unslant">
              {phaseAt(hour) === 'night' ? '☾' : '☀'} {clockText(hour)} · BACK TO LIVE ↺
            </span>
          </button>
        ) : (
          <div className="slant hud-weather" title="Time in Mysuru">
            <span className="unslant">
              {phaseAt(hour) === 'night' ? '☾' : '☀'} {clockText(hour)}
            </span>
          </div>
        )}
        <LightsPill hour={hour} />
        <MiniMap />
      </div>

      <div className={`hud-keys${talking ? ' hud-keys--hidden' : ''}`}>
        <div className="hud-key">
          <Keycap k="WASD" wide /> MOVE
        </div>
        <div className="hud-key">
          <Keycap k="SHIFT" wide /> RUN
        </div>
        <div className="hud-key">
          <Keycap k="MOUSE" wide /> LOOK
        </div>
        <div className="hud-key">
          <Keycap k="E" /> INTERACT
        </div>
        <div className="hud-key">
          <Keycap k="F" /> FIND
        </div>

        <div className="hud-key">
          <Keycap k="ESC" wide /> PAUSE
        </div>
      </div>

      {!locked && !talking && (
        <div className="hud-hint slant">
          <span className="unslant">CLICK TO LOOK AROUND</span>
        </div>
      )}
    </div>
  )
}

/** When Amba Vilas lights up next (real Mysuru time), or that it's lit. */
function LightsPill({ hour }: { hour: number }) {
  const ms = untilLights()
  void hour // re-renders with the clock
  return (
    <div className={`slant hud-lights${ms <= 0 ? ' hud-lights--on' : ''}`} title="Amba Vilas Palace is lit on Sundays, 7–8 PM">
      <span className="unslant">
        {clockHeld() && ms > 0 ? 'REAL PALACE LIGHTS' : 'PALACE LIGHTS'} · {lightsLabel(ms)}
      </span>
    </div>
  )
}
