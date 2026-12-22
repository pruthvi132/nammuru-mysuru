'use client'

import { useEffect, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { useGame } from '../store'
import { useDirectory } from '../people/directory'
import { districtInfo, homeDistrict } from '../districts/registry'
import { requestLook } from '../player/input'
import { useAccess } from '../access'
import { useOnboarding } from '../onboarding'
import { HOSTED } from '@/lib/hosting'
import { holdClock, useClock } from '../scene/time'
import { forceLights } from '../scene/illumination'
import { clockText, mysuruHour } from '../scene/daylight'
import { requestJump } from '../player/jump'
import { PALACE_AT } from '../districts/palace/streets'
import { LOADING_LINES } from '../nammuru/places'
import { useNammuru } from '../nammuru/platform'
import { lightsLabel, untilLights } from '../nammuru/ui'
import { LoaderLogo } from './Logo'

type MomentId = 'now' | 'sunrise' | 'lights'
type Moment = { id: MomentId; k: string; title: string; kn: string; line: string; hour: number | null; lights?: boolean }

const MOMENTS: Moment[] = [
  { id: 'now', k: 'RIGHT NOW', title: 'MYSURU, LIVE', kn: 'ಈಗ', line: 'The city on its real clock. Start by the palace’s north gate.', hour: null },
  { id: 'sunrise', k: '6:20 AM', title: 'SUNRISE ON THE BUND', kn: 'ಕುಕ್ಕರಹಳ್ಳಿ ಕೆರೆ', line: 'Kukkarahalli Lake as the walkers come out.', hour: 6.33 },
  { id: 'lights', k: '7:15 PM', title: 'PALACE LIGHTS', kn: 'ಅರಮನೆ ದೀಪಾಲಂಕಾರ', line: 'Through the north gate, every bulb on.', hour: 19.25, lights: true },
]

/** Hold the city at a moment's hour (the title screen's sky changes behind you as you pick). */
function preview(m: Moment) {
  holdClock(m.hour)
  forceLights(!!m.lights)
}

function Moments({ sel, setSel, ready, onEnter }: { sel: number; setSel: (n: number) => void; ready: boolean; onEnter: (m: Moment) => void }) {
  useClock((s) => s.hour) // ticks the real time below
  const hour = mysuruHour(Date.now())
  const pickedAtPress = useRef<boolean | null>(null)
  const realLights = untilLights()
  return (
    <div className="moments" role="listbox" aria-label="Pick your moment">
      {MOMENTS.map((m, i) => (
        <button
          key={m.id}
          role="option"
          aria-selected={sel === i}
          className={`moment slant moment--${m.id}${sel === i ? ' moment--on' : ''}`}
          // A mouse previews on hover. A tap only picks the card: phones fire a fake mouseenter and a
          // focus before the click, so "was it already picked?" is read when the finger goes down,
          // and the second tap is what goes in.
          onPointerEnter={(e) => {
            if (e.pointerType !== 'mouse') return
            setSel(i)
            preview(m)
          }}
          onPointerDown={() => {
            pickedAtPress.current = sel === i
          }}
          onFocus={() => {
            setSel(i)
            preview(m)
          }}
          onClick={() => {
            const picked = pickedAtPress.current ?? sel === i
            pickedAtPress.current = null
            if (picked && ready) onEnter(m)
            else {
              setSel(i)
              preview(m)
            }
          }}
        >
          <span className="unslant moment-body">
            <span className="moment-k">{m.id === 'now' && sel !== i ? clockText(hour) : m.k}</span>
            <span className="moment-title">{m.title}</span>
            <span className="moment-kn" lang="kn">
              {m.kn}
            </span>
            <span className="moment-line">{m.line}</span>
            {m.id === 'lights' && <span className="moment-real">Real lighting · {lightsLabel(realLights).toLowerCase()}</span>}
          </span>
        </button>
      ))}
    </div>
  )
}

function LoadingLine() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % LOADING_LINES.length), 1700)
    return () => clearInterval(t)
  }, [])
  return (
    <span key={i} className="loader-line">
      {LOADING_LINES[i]}
    </span>
  )
}

function WhoChip() {
  const state = useNammuru((s) => s.state)
  const residents = useNammuru((s) => s.residents.length)
  const live = useNammuru((s) => Object.keys(s.here).length)
  const me = useNammuru((s) => s.me)
  if (!HOSTED) return null
  const line =
    state === 'member'
      ? me
        ? `SIGNED IN AS ${me.name.split(' ')[0].toUpperCase()}`
        : 'SIGNED IN WITH CLAUDE · MAKE YOUR CARD INSIDE'
      : state === 'visitor'
        ? 'VISITING · YOU CAN LOOK AROUND'
        : state === 'connecting'
          ? 'CHECKING WHO YOU ARE…'
          : 'WALKING AS A GHOST'
  return (
    <div className="intro-who slant">
      <span className="unslant">
        <b>{line}</b>
        {(residents > 0 || live > 0) && (
          <em>
            {residents} RESIDENT{residents === 1 ? '' : 'S'}
            {live > 0 ? ` · ${live} WALKING NOW` : ''}
          </em>
        )}
      </span>
    </div>
  )
}

/** Title screen over a slow cinematic orbit of the block. */
export function Intro() {
  const phase = useGame((s) => s.phase)
  const ready = useGame((s) => s.ready)
  const enter = useGame((s) => s.enter)
  const me = useDirectory((s) => s.me)
  const hasAccount = useDirectory((s) => !!s.userId)
  const { progress } = useProgress()
  const pct = ready ? 100 : Math.min(99, Math.round(progress))
  // invite landing (?invite=CODE): check the code while the city loads, greet them with who vouched
  const linkCode = useAccess((s) => s.linkCode)
  const codeState = useAccess((s) => s.codeState)
  const inviter = useAccess((s) => s.inviter)
  const invited = !me && !!linkCode && codeState === 'ok' && !!inviter

  useEffect(() => {
    const a = useAccess.getState()
    if (!a.linkCode || useDirectory.getState().me) return
    useAccess.setState({ code: a.linkCode })
    void a.checkCode()
  }, [])

  const [sel, setSel] = useState(0)
  const start = (m: Moment = MOMENTS[sel]) => {
    if (!ready) return
    preview(m)
    const g = useGame.getState()
    if (m.id === 'sunrise') {
      g.setDistrict('manasagangotri')
      requestJump('manasagangotri', 6, -9.6, 6, -40, 0.06)
      useNammuru.setState({ told: { id: 'kere', at: Date.now() } })
    } else if (m.id === 'lights') {
      g.setDistrict('palace')
      requestJump('palace', 30.2, 3.4, PALACE_AT.x, PALACE_AT.z, -0.1)
      useNammuru.setState({ told: { id: 'palace', at: Date.now() } })
    } else if (me) {
      // signed-in players start in the district they live in
      g.setDistrict(homeDistrict(me.location))
    }
    enter()
    requestLook()
  }

  // ← → pick a moment, Enter goes
  useEffect(() => {
    if (phase !== 'intro' || invited) return
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
        const n = (sel + (e.code === 'ArrowRight' ? 1 : MOMENTS.length - 1)) % MOMENTS.length
        setSel(n)
        preview(MOMENTS[n])
      }
      if (e.code === 'Enter' && !e.repeat && ready && !(e.target instanceof HTMLButtonElement)) start()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // residents coming back: into the city, then straight to the email sign-in (same screen as the pause menu's)
  const signIn = () => {
    if (!ready) return
    enter()
    useAccess.setState({ signinNext: true })
    useGame.getState().startCreate()
  }

  // straight into the gate, on the code step with the ✓ already showing
  const accept = () => {
    if (!ready) return
    enter()
    useOnboarding.getState().setStep(0)
    useGame.getState().startCreate()
  }

  return (
    <div className={`intro${phase !== 'intro' ? ' intro--gone' : ''}${ready ? ' intro--ready' : ''}`}>
      <div className="intro-shade" />
      <div className="intro-tag slant">
        <span className="unslant">{HOSTED ? 'NAMMA MYSURU · EARLY ACCESS' : 'EARLY ACCESS'}</span>
      </div>
      {/* one column on phones (title, moments, the way in) so nothing can overlap; on desktop it dissolves */}
      <div className="intro-stack">
        {invited ? (
          <div className="intro-title intro-title--invite">
            <div className="intro-kicker">YOU’RE INVITED</div>
            <h1>{inviter.name.split(' ')[0].toUpperCase()} INVITED YOU</h1>
            {inviter.role && <p className="intro-invite-role">{inviter.role}</p>}
            <p>Walk Mysuru with the people who are here. When you’re ready, you go live, no review.</p>
          </div>
        ) : (
          <div className="intro-title">
            <div className="intro-kicker">NAMMA</div>
            <h1>MYSURU</h1>
            <p className="intro-kn" lang="kn">ನಮ್ಮ ಮೈಸೂರು</p>
            <p>Walk Mysuru before you arrive. Meet who’s here when you do.</p>
            {!me && <p className="intro-note">You’ll arrive invisible. Move in whenever you’re ready.</p>}
          </div>
        )}
        {!invited && <Moments sel={sel} setSel={setSel} ready={ready} onEnter={start} />}
        <div className="intro-cta">
          {ready ? (
            invited ? (
              <>
                <button className="btn-primary slant" onClick={accept} autoFocus>
                  <span className="unslant">ACCEPT INVITE ▸</span>
                </button>
                <button className="intro-later" onClick={() => start()}>
                  LOOK AROUND FIRST
                </button>
              </>
            ) : (
              <>
              <button className="btn-primary slant" onClick={() => start()} autoFocus>
                <span className="unslant">
                  {MOMENTS[sel].id === 'sunrise'
                    ? 'WALK THE BUND ▸'
                    : MOMENTS[sel].id === 'lights'
                      ? 'STAND AT THE NORTH GATE ▸'
                      : me
                        ? `ENTER ${districtInfo(homeDistrict(me.location)).title} AS ${me.name.split(' ')[0].toUpperCase()} ▸`
                        : 'ENTER THE PALACE QUARTER ▸'}
                </span>
              </button>
              {!HOSTED && !me && !hasAccount && (
                <button className="intro-later intro-signin" onClick={signIn}>
                  ALREADY A RESIDENT? <b>SIGN IN ▸</b>
                </button>
              )}
              </>
            )
          ) : (
            <div className="loader-row">
              <LoaderLogo fill={pct / 100} />
              <div className="loader slant">
                <div className="loader-fill" style={{ width: `${pct}%` }} />
                <span className="unslant loader-label">
                  {pct}% <LoadingLine />
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
      <WhoChip />
    </div>
  )
}
