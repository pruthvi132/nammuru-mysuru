'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { HOSTED } from '@/lib/hosting'
import { useGame } from '../store'
import { useOnboarding } from '../onboarding'
import { districtInfo, DISTRICTS, type DistrictId } from '../districts/registry'
import { isTyping, requestLook } from '../player/input'
import { requestJump } from '../player/jump'
import { useClock } from '../scene/time'
import { KIND_LABEL, PLACES, placeByLabel, type Place } from './places'
import {
  markSeen,
  nameOf,
  openPanel,
  postKatte,
  sendChat,
  threads,
  threadWith,
  useNammuru,
  katteLines,
} from './platform'

// NAMMURU UI: the dock (guide · katte · chats · your card), the walk guide, story cards at landmarks,
// the Katte (each district's town square) and 1:1 chats. Everything typed by people is rendered as text.

const ago = (t: number) => {
  const s = Math.max(0, (Date.now() - t) / 1000)
  if (s < 60) return 'now'
  if (s < 3600) return `${Math.floor(s / 60)}m`
  if (s < 86400) return `${Math.floor(s / 3600)}h`
  return `${Math.floor(s / 86400)}d`
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || '·'

/** A resident's colour, stable per id (no platform colours: residents aren't platform users to each other). */
const hue = (id: string) => {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return `hsl(${h % 360} 62% 58%)`
}

function Face({ id, name, size = 30 }: { id: string; name: string; size?: number }) {
  return (
    <span className="nm-face" style={{ background: hue(id), width: size, height: size, fontSize: size * 0.38 }} aria-hidden>
      {initials(name)}
    </span>
  )
}

export { lightsLabel, untilLights } from './lights'
import { lightsLabel, untilLights } from './lights'

// --- going somewhere ----------------------------------------------------------------------------

export function goTo(p: Place) {
  const g = useGame.getState()
  requestJump(p.district, p.stand[0], p.stand[1], p.look[0], p.look[1], p.pitch ?? 0.16)
  openPanel(null)
  useNammuru.setState({ told: { id: p.id, at: Date.now() } })
  if (g.district !== p.district) {
    g.startTravel(p.district)
    return
  }
  useNammuru.setState({ blink: Date.now() })
  requestLook()
}

// --- dock -----------------------------------------------------------------------------------------

export function NammuruDock() {
  const phase = useGame((s) => s.phase)
  const panel = useNammuru((s) => s.panel)
  const state = useNammuru((s) => s.state)
  const me = useNammuru((s) => s.me)
  const unread = useNammuru(() => threads().some((t) => t.unread))
  const here = useNammuru((s) => s.here)
  const residents = useNammuru((s) => s.residents)
  const busy = useGame((s) => !!s.openId || s.searchOpen || s.paused || s.portalOpen || !!s.travel)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const g = useGame.getState()
      if (g.phase !== 'play' || isTyping(e) || e.repeat || g.searchOpen || g.paused || g.portalOpen || g.travel) return
      const map: Record<string, 'walk' | 'katte' | 'chats'> = { KeyG: 'walk', KeyK: 'katte', KeyT: 'chats' }
      const want = map[e.code]
      if (!want) {
        if (e.code === 'Escape' && useNammuru.getState().panel) {
          e.stopPropagation()
          openPanel(null)
        }
        return
      }
      e.preventDefault()
      openPanel(useNammuru.getState().panel === want ? null : want)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  if (!HOSTED || phase !== 'play') return null
  const liveIds = Object.keys(here)
  const faces = liveIds.slice(0, 4)
  const tab = (id: 'walk' | 'katte' | 'chats', label: string, key: string, dot = false) => (
    <button className={`nm-tab slant${panel === id ? ' nm-tab--on' : ''}`} onClick={() => openPanel(panel === id ? null : id)}>
      <span className="unslant">
        {label}
        {dot && <i className="nm-dot" />}
        <span className="nm-kbd">{key}</span>
      </span>
    </button>
  )

  return (
    <div className={`nm-dock${busy ? ' nm-dock--quiet' : ''}`}>
      {liveIds.length > 0 && (
        <div className="nm-live slant" title="Residents walking the city right now">
          <span className="unslant">
            <span className="nm-faces">
              {faces.map((id) => (
                <Face key={id} id={id} name={nameOf(id)} size={22} />
              ))}
            </span>
            {liveIds.length} IN THE CITY
          </span>
        </div>
      )}
      <div className="nm-tabs">
        {tab('walk', 'GUIDE', 'G')}
        {tab('katte', 'KATTE', 'K')}
        {state === 'member' && tab('chats', 'CHATS', 'T', unread)}
        {state === 'member' && me && (
          <button
            className="nm-tab nm-tab--me slant"
            onClick={() => {
              openPanel(null)
              const ob = useOnboarding.getState()
              ob.fromProfile()
              ob.setStep(1)
              useGame.getState().startCreate()
            }}
          >
            <span className="unslant">
              <Face id={me.id} name={me.name} size={20} />
              <span className="nm-me-label">YOUR CARD</span>
            </span>
          </button>
        )}
      </div>
      {residents.length > 0 && (
        <span className="nm-count">
          {residents.length} RESIDENT{residents.length === 1 ? '' : 'S'}
        </span>
      )}
    </div>
  )
}

// --- side sheet -----------------------------------------------------------------------------------

function Sheet({ title, kn, children, wide }: { title: string; kn?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <aside className={`nm-sheet${wide ? ' nm-sheet--wide' : ''}`} onKeyDown={(e) => e.stopPropagation()}>
      <header className="nm-sheet-top">
        <div>
          <h2>{title}</h2>
          {kn && (
            <p className="nm-kn" lang="kn">
              {kn}
            </p>
          )}
        </div>
        <button className="nm-x" onClick={() => openPanel(null)} aria-label="Close">
          ✕
        </button>
      </header>
      {children}
    </aside>
  )
}

// --- walk guide -----------------------------------------------------------------------------------

const FILTERS: { id: 'all' | Place['kind']; label: string }[] = [
  { id: 'all', label: 'ALL' },
  { id: 'heritage', label: 'HERITAGE' },
  { id: 'college', label: 'COLLEGES' },
  { id: 'food', label: 'FOOD' },
  { id: 'street', label: 'STREET' },
  { id: 'nature', label: 'NATURE' },
]

function WalkGuide() {
  const [f, setF] = useState<(typeof FILTERS)[number]['id']>('all')
  const district = useGame((s) => s.district)
  useClock((s) => s.hour)
  const lights = untilLights()
  const list = PLACES.filter((p) => f === 'all' || p.kind === f)
  const groups = DISTRICTS.filter((d) => d.built)
    .map((d) => ({ d, items: list.filter((p) => p.district === d.id) }))
    .filter((g) => g.items.length)
    .sort((a, b) => (a.d.id === district ? -1 : b.d.id === district ? 1 : 0))
  return (
    <Sheet title="WALK GUIDE" kn="ನಡೆದು ನೋಡಿ">
      <button className={`nm-lights${lights <= 0 ? ' nm-lights--on' : ''}`} onClick={() => goTo(PLACES[0])}>
        <span className="nm-lights-k">AMBA VILAS LIGHTS</span>
        <span className="nm-lights-v">{lightsLabel(lights)}</span>
        <span className="nm-lights-s">Sundays 7–8 PM, Mysuru time · tap to stand on Palace Road</span>
      </button>
      <div className="nm-filters">
        {FILTERS.map((x) => (
          <button key={x.id} className={`chip slant${f === x.id ? ' chip--on' : ''}`} onClick={() => setF(x.id)}>
            <span className="unslant chip-name">{x.label}</span>
          </button>
        ))}
      </div>
      <div className="nm-scroll">
        {groups.map(({ d, items }) => (
          <section key={d.id} className="nm-group">
            <h3 style={{ borderColor: d.accent }}>
              {d.title}
              {d.id === district && <em>YOU’RE HERE</em>}
            </h3>
            {items.map((p) => (
              <article key={p.id} className="nm-place">
                <div className="nm-place-body">
                  <span className={`nm-kind nm-kind--${p.kind}`}>{KIND_LABEL[p.kind]}</span>
                  <h4>{p.name ?? p.label}</h4>
                  {p.kn && (
                    <p className="nm-kn" lang="kn">
                      {p.kn}
                    </p>
                  )}
                  <p className="nm-story">{p.story}</p>
                </div>
                <button className="btn-primary slant nm-go" onClick={() => goTo(p)}>
                  <span className="unslant">{p.district === district ? 'GO ▸' : 'TRAVEL ▸'}</span>
                </button>
              </article>
            ))}
          </section>
        ))}
      </div>
    </Sheet>
  )
}

// --- story card at landmarks ----------------------------------------------------------------------

export function StoryCard() {
  const phase = useGame((s) => s.phase)
  const landmark = useGame((s) => s.landmark)
  const district = useGame((s) => s.district)
  const busy = useGame((s) => !!s.openId || s.searchOpen || s.paused || !!s.travel)
  const panel = useNammuru((s) => s.panel)
  const told = useNammuru((s) => s.told)
  const [shown, setShown] = useState<Place | null>(null)

  // one story at a time, for 9 s
  const hide = useRef(0)
  const toldAt = useRef(0)
  const show = (p: Place) => {
    setShown(p)
    clearTimeout(hide.current)
    hide.current = window.setTimeout(() => setShown(null), 9000)
  }
  useEffect(() => () => clearTimeout(hide.current), [])

  // a jump from the guide tells its place's story when you land (wherever the landmark radius ends)
  useEffect(() => {
    const p = told ? (PLACES.find((x) => x.id === told.id) ?? null) : null
    if (!p || p.district !== district) return
    toldAt.current = Date.now()
    show(p)
    useNammuru.setState({ told: null })
  }, [told, district])

  // walking up to a spot tells its story, then gets out of the way
  useEffect(() => {
    const p = placeByLabel(district as DistrictId, landmark)
    const telling = Date.now() - toldAt.current < 9000
    if (p) return telling ? undefined : show(p)
    // walked away: hide, unless a jump's story just started
    if (!telling) setShown(null)
  }, [landmark, district])

  if (phase !== 'play' || !shown || busy || panel) return null
  return (
    <div className="nm-story-card" key={shown.id}>
      <span className={`nm-kind nm-kind--${shown.kind}`}>{KIND_LABEL[shown.kind]}</span>
      <h4 className="nm-story-title">{shown.name ?? shown.label}</h4>
      {shown.kn && (
        <p className="nm-kn" lang="kn">
          {shown.kn}
        </p>
      )}
      <p className="nm-story">{shown.story}</p>
    </div>
  )
}

// --- the katte ------------------------------------------------------------------------------------

function Katte() {
  const district = useGame((s) => s.district) as DistrictId
  const state = useNammuru((s) => s.state)
  const uid = useNammuru((s) => s.uid)
  const me = useNammuru((s) => s.me)
  useNammuru((s) => s.residents)
  const katte = useNammuru((s) => s.katte)
  const katteErr = useNammuru((s) => s.katteError)
  const lines = katteLines(katte, district)
  const err = state === 'signed-out' || state === 'off' ? 'signed-out' : katteErr
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const list = useRef<HTMLDivElement>(null)

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [lines?.length])

  const send = async () => {
    const x = text.trim()
    if (!x || sending) return
    setSending(true)
    try {
      await postKatte(district, x)
      setText('')
    } catch {
      useGame.getState().showToast('COULDN’T POST · TRY AGAIN', 'bad')
    }
    setSending(false)
  }

  const info = districtInfo(district)
  const canPost = state === 'member' && !!me
  return (
    <Sheet title={`${info.title} KATTE`} kn="ಕಟ್ಟೆ · the town square">
      <p className="nm-lede">The katte is where the street talks. Everyone with the link reads it; residents post.</p>
      <div className="nm-scroll nm-msgs" ref={list}>
        {err === 'signed-out' ? (
          <p className="nm-empty">Open this link signed in to Claude to read the katte.</p>
        ) : err ? (
          <p className="nm-empty">The katte isn’t reachable right now.</p>
        ) : lines === null ? (
          <p className="nm-empty">Listening…</p>
        ) : lines.length === 0 ? (
          <p className="nm-empty">Quiet so far. Say namaskara.</p>
        ) : (
          lines.map((l) => {
            const name = nameOf(l.uid)
            return (
              <div key={l.id} className={`nm-msg${l.uid === uid ? ' nm-msg--me' : ''}`}>
                <Face id={l.uid} name={name} size={26} />
                <div>
                  <span className="nm-msg-who">
                    {l.uid === uid ? 'YOU' : name} <em>{ago(l.t)}</em>
                  </span>
                  <p>{l.x}</p>
                </div>
              </div>
            )
          })
        )}
      </div>
      {canPost ? (
        <div className="nm-compose">
          <input
            value={text}
            maxLength={280}
            placeholder={`Say something to ${info.title.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}…`}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation()
              if (e.key === 'Enter') void send()
              if (e.key === 'Escape') openPanel(null)
            }}
            autoFocus
          />
          <button className="btn-primary slant" disabled={!text.trim() || sending} onClick={send}>
            <span className="unslant">POST</span>
          </button>
        </div>
      ) : (
        <p className="nm-note">{state === 'member' ? 'Make your resident card to post here.' : 'Residents post here. You’re reading along.'}</p>
      )}
    </Sheet>
  )
}

// --- chats ----------------------------------------------------------------------------------------

function Chats() {
  const chatWith = useNammuru((s) => s.chatWith)
  useNammuru((s) => s.talk)
  useNammuru((s) => s.residents)
  const list = threads()
  if (chatWith) return <Thread other={chatWith} />
  return (
    <Sheet title="CHATS" kn="ಮಾತುಕತೆ">
      <p className="nm-lede">One-to-one notes with residents. Anyone invited to this link could read them, so keep it to hellos and plans.</p>
      <div className="nm-scroll">
        {list.length === 0 ? (
          <p className="nm-empty">No chats yet. Walk up to someone, open their card and say hi.</p>
        ) : (
          list.map((t) => (
            <button key={t.id} className="nm-thread" onClick={() => useNammuru.setState({ chatWith: t.id })}>
              <Face id={t.id} name={nameOf(t.id)} />
              <span className="nm-thread-body">
                <b>{nameOf(t.id)}</b>
                <span>
                  {t.last.from === t.id ? '' : 'You: '}
                  {t.last.x}
                </span>
              </span>
              <em>{ago(t.last.t)}</em>
              {t.unread && <i className="nm-dot" />}
            </button>
          ))
        )}
      </div>
    </Sheet>
  )
}

function Thread({ other }: { other: string }) {
  useNammuru((s) => s.talk)
  const resident = useNammuru((s) => s.residents.find((r) => r.id === other))
  const online = useNammuru((s) => s.here[other])
  const lines = threadWith(other)
  const [text, setText] = useState('')
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight })
    markSeen(other)
  }, [lines.length, other])
  const send = async () => {
    const x = text.trim()
    if (!x) return
    setText('')
    try {
      await sendChat(other, x)
    } catch {
      setText(x)
      useGame.getState().showToast('COULDN’T SEND · TRY AGAIN', 'bad')
    }
  }
  const name = resident?.name ?? 'Someone'
  return (
    <Sheet title={name.toUpperCase()} kn={resident ? `${resident.role}${resident.company ? ` · ${resident.company}` : ''}` : undefined}>
      <div className="nm-thread-top">
        <button className="pp-btn slant" onClick={() => useNammuru.setState({ chatWith: null })}>
          <span className="unslant">◀ ALL CHATS</span>
        </button>
        <span className={`nm-presence${online ? ' nm-presence--on' : ''}`}>{online ? `IN ${districtInfo(online as DistrictId).title}` : 'NOT IN THE CITY'}</span>
      </div>
      <div className="nm-scroll nm-msgs" ref={box}>
        {lines.length === 0 ? (
          <p className="nm-empty">Say hi to {name.split(' ')[0]}. They’ll see it when they’re next in the city.</p>
        ) : (
          lines.map((l, i) => (
            <div key={i} className={`nm-bubble${l.from === other ? '' : ' nm-bubble--me'}`}>
              <p>{l.x}</p>
              <em>{ago(l.t)}</em>
            </div>
          ))
        )}
      </div>
      <div className="nm-compose">
        <input
          value={text}
          maxLength={500}
          placeholder={`Message ${name.split(' ')[0]}…`}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Enter') void send()
            if (e.key === 'Escape') openPanel(null)
          }}
          autoFocus
        />
        <button className="btn-primary slant" disabled={!text.trim()} onClick={send}>
          <span className="unslant">SEND</span>
        </button>
      </div>
    </Sheet>
  )
}

// --- the profile panel's action -------------------------------------------------------------------

/** In a resident's card: say hi (hosted build). Samples are made up and say so. */
export function SayHi({ id, sample }: { id: string; sample?: boolean }) {
  const state = useNammuru((s) => s.state)
  const me = useNammuru((s) => s.me)
  const online = useNammuru((s) => s.here[id])
  if (sample)
    return (
      <p className="nm-sample">
        A made-up sample resident, here until real people move in.
      </p>
    )
  if (state !== 'member' || !me)
    return <p className="nm-sample">{state === 'member' ? 'Make your resident card to say hi.' : 'Residents can say hi to each other here.'}</p>
  return (
    <button
      className="btn-primary slant pp-connect"
      onClick={() => {
        useGame.getState().closeProfile()
        openPanel('chats', id)
      }}
    >
      <span className="unslant">{online ? 'SAY HI · THEY’RE HERE ▸' : 'SAY HI ▸'}</span>
    </button>
  )
}

// --- panels + blink -------------------------------------------------------------------------------

export function NammuruPanels() {
  const phase = useGame((s) => s.phase)
  const panel = useNammuru((s) => s.panel)
  const blink = useNammuru((s) => s.blink)
  // a panel is open: release the mouse so it can be clicked
  useEffect(() => {
    if (panel) document.exitPointerLock?.()
  }, [panel])
  if (!HOSTED || phase !== 'play') return blink ? <div key={blink} className="nm-blink" /> : null
  return (
    <>
      {blink > 0 && <div key={blink} className="nm-blink" />}
      {panel === 'walk' && <WalkGuide />}
      {panel === 'katte' && <Katte />}
      {panel === 'chats' && <Chats />}
    </>
  )
}

/** Ticks every 30 s, for countdowns. */
export function useMinute() {
  return useSyncExternalStore(
    (fn) => {
      const t = setInterval(fn, 30_000)
      return () => clearInterval(t)
    },
    () => Math.floor(Date.now() / 30_000),
    () => 0,
  )
}

