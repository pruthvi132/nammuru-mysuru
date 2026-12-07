'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useGame } from '../store'
import { useAccess } from '../access'
import { useConnect } from '../connect'
import { useOnboarding } from '../onboarding'
import { districtInfo, DISTRICTS, homeDistrict, type DistrictId } from '../districts/registry'
import { isTyping, requestLook } from '../player/input'
import { requestJump } from '../player/jump'
import { useClock } from '../scene/time'
import { isTouch } from '../device'
import { useDirectory } from '../people/directory'
import { openYou } from '../hud/YouPanel'
import { KIND_LABEL, PLACES, placeByLabel, placeLinks, type Place } from './places'
import { STAMPABLE, usePassport } from '../passport'
import { makePassportCard, sharePassportCard } from '../passportCard'
import { StampImg } from '../hud/Passport'
import {
  BACKEND,
  markSeen,
  nameOf,
  openPanel,
  postKatte,
  sendChat,
  threads,
  threadWith,
  useNammuru,
  katteLines,
  MAX_WORK,
  saveWork,
  WORK_KINDS,
  type Resident,
  type Work,
  type WorkKind,
} from './platform'

// NAMMURU UI: the dock (guide · katte · chats · your card), the walk guide, story cards at landmarks,
// the Katte (each district's town square) and 1:1 chats. Everything typed by people is rendered as text.

const WEB = BACKEND === 'supabase'

/** Signed in on the website, card or application waiting for approval. */
const useWaiting = () => {
  const waiting = useNammuru((s) => s.waiting)
  const review = useAccess((s) => s.status === 'review')
  return WEB && (waiting || review)
}

/** Unseen requests, matches and messages in the website's connections tray. */
const useTrayUnread = () =>
  useConnect((s) => s.items.some((c) => (!c.seen && ((c.dir === 'in' && c.state === 'pending') || (c.dir === 'out' && c.state === 'matched'))) || c.unread > 0))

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
  const hostedUnread = useNammuru(() => threads().some((t) => t.unread))
  const trayUnread = useTrayUnread()
  const unread = WEB ? trayUnread : hostedUnread
  const here = useNammuru((s) => s.here)
  const residents = useNammuru((s) => s.residents)
  const busy = useGame((s) => !!s.openId || s.searchOpen || s.paused || s.portalOpen || !!s.travel || s.profileOpen || s.statusOpen || s.invitesOpen || s.connectOpen)
  // on the website, anyone signed in (approved or still in review) gets their face here: it opens YOU
  const signedIn = useDirectory((s) => s.me)
  const hasAccount = useDirectory((s) => !!s.userId)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const g = useGame.getState()
      if (g.phase !== 'play' || isTyping(e) || e.repeat || g.searchOpen || g.paused || g.portalOpen || g.travel) return
      const map: Record<string, 'walk' | 'katte' | 'chats' | 'work'> = { KeyG: 'walk', KeyK: 'katte', KeyT: 'chats', KeyB: 'work' }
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

  if (phase !== 'play') return null
  const liveIds = Object.keys(here)
  const faces = liveIds.slice(0, 4)
  const tab = (id: 'walk' | 'katte' | 'chats' | 'work', label: string, key: string, dot = false) => (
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
        {tab('work', 'WORK', 'B')}
        {tab('katte', 'KATTE', 'K')}
        {state === 'member' && (!WEB || me) && tab('chats', 'CHATS', 'T', unread)}
        {(WEB ? signedIn : state === 'member' && me) ? (
          <button
            className="nm-tab nm-tab--me slant"
            aria-label="You: your card, look, status and invites"
            onClick={() => {
              openPanel(null)
              openYou('profile')
            }}
          >
            <span className="unslant">
              <Face id={(WEB ? signedIn : me)!.id} name={(WEB ? signedIn : me)!.name} size={20} />
              <span className="nm-me-label">YOU</span>
              <span className="nm-kbd">V</span>
            </span>
          </button>
        ) : (
          WEB && (
            // phones only (desktop has the invisible bar): SIGN IN for residents coming back, JOIN for everyone new
            <>
              {!hasAccount && (
                <button
                  className="nm-tab nm-tab--signin slant"
                  onClick={() => {
                    openPanel(null)
                    useAccess.setState({ signinNext: true })
                    useGame.getState().startCreate()
                  }}
                >
                  <span className="unslant">SIGN IN</span>
                </button>
              )}
              <button
                className="nm-tab nm-tab--join slant"
                onClick={() => {
                  openPanel(null)
                  useOnboarding.getState().setStep(0)
                  useGame.getState().startCreate()
                }}
              >
                <span className="unslant">
                  <svg className="nm-join-icon" viewBox="0 0 24 32" aria-hidden>
                    <circle cx="12" cy="8" r="5.5" />
                    <path d="M2.5 31v-7.5C2.5 18 6.8 15.5 12 15.5s9.5 2.5 9.5 8V31" />
                  </svg>
                  JOIN
                </span>
              </button>
            </>
          )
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
  { id: 'stay', label: 'STAY' },
]

function WalkGuide() {
  const [f, setF] = useState<(typeof FILTERS)[number]['id']>('all')
  const district = useGame((s) => s.district)
  useClock((s) => s.hour)
  const lights = untilLights()
  const list = PLACES.filter((p) => !p.quiet && (f === 'all' || p.kind === f))
  const stamps = usePassport((s) => s.stamps)
  const got = STAMPABLE.filter((p) => stamps[p.id]).length
  const groups = DISTRICTS.filter((d) => d.built)
    .map((d) => ({ d, items: list.filter((p) => p.district === d.id) }))
    .filter((g) => g.items.length)
    .sort((a, b) => (a.d.id === district ? -1 : b.d.id === district ? 1 : 0))
  return (
    <Sheet title="WALK GUIDE" kn="ನಡೆದು ನೋಡಿ">
      <button className="nm-passport slant" onClick={() => openPanel('passport')}>
        <span className="unslant">
          <span className="nm-passport-k">MY MYSURU PASSPORT</span>
          <span className="nm-passport-v">
            {got} / {STAMPABLE.length} STAMPS ▸
          </span>
        </span>
      </button>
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
                  {stamps[p.id] && <span className="nm-stamped">STAMPED</span>}
                  <h4>{p.name ?? p.label}</h4>
                  {p.kn && (
                    <p className="nm-kn" lang="kn">
                      {p.kn}
                    </p>
                  )}
                  <p className="nm-story">{p.story}</p>
                  <PlaceLinks p={p} />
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

// --- the passport --------------------------------------------------------------------------------

function Passport() {
  const stamps = usePassport((s) => s.stamps)
  const me = useDirectory((s) => s.me)
  const [note, setNote] = useState<string | null>(null)
  const got = STAMPABLE.filter((p) => stamps[p.id]).length
  // the card is drawn as soon as the passport opens (and again if a stamp lands), so SHARE opens the share sheet at once
  const card = useRef<Blob | null>(null)
  const name = me?.name ?? null
  useEffect(() => {
    let live = true
    card.current = null
    makePassportCard(stamps, name)
      .then((b) => {
        if (live) card.current = b
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [stamps, name])
  // each district's page: your stamps first, in the order you got them, then the places still to go
  const groups = DISTRICTS.filter((d) => d.built)
    .map((d) => {
      const all = STAMPABLE.filter((p) => p.district === d.id)
      const done = all.filter((p) => stamps[p.id]).sort((a, b) => stamps[a.id] - stamps[b.id])
      return { d, items: [...done, ...all.filter((p) => !stamps[p.id])] }
    })
    .filter((g) => g.items.length)
  const share = async () => {
    const blob = card.current ?? (await makePassportCard(stamps, name).catch(() => null))
    if (!blob) return setNote('COULDN’T MAKE THE CARD. TRY AGAIN.')
    const r = await sharePassportCard(blob, got)
    setNote(r === 'saved' ? 'SAVED: POST IT TO YOUR STORY' : r === 'failed' ? 'COULDN’T SHARE THE CARD. TRY AGAIN.' : null)
  }
  return (
    <Sheet title="MYSURU PASSPORT" kn="ಮೈಸೂರು ಪಾಸ್‌ಪೋರ್ಟ್">
      <div className="pass-head">
        <div className="pass-count">
          <b>{got}</b>
          <span>OF {STAMPABLE.length} PLACES</span>
        </div>
        <div className="pass-bar">
          <i style={{ width: `${(got / STAMPABLE.length) * 100}%` }} />
        </div>
        <p>Walk up to a place in the guide and you get its stamp. Tap an empty one to go there.</p>
        <button className="btn-primary slant pass-share" onClick={share}>
          <span className="unslant">SHARE MY PASSPORT</span>
        </button>
        {note && <p className="pass-note">{note}</p>}
      </div>
      <div className="nm-scroll">
        {/* the pages: paper with a security print, each district's stamps in its own ink */}
        <div className="pass-page">
          {groups.map(({ d, items }) => (
            <section key={d.id} className="pass-group">
              <h3>
                {d.title}
                <em>
                  {items.filter((p) => stamps[p.id]).length} / {items.length}
                </em>
              </h3>
              <div className="pass-grid">
                {items.map((p) =>
                  stamps[p.id] ? (
                    <div key={p.id} className="pass-slot" title={p.name ?? p.label}>
                      <StampImg p={p} at={stamps[p.id]} className="pass-ink" />
                    </div>
                  ) : (
                    <button key={p.id} className="pass-slot pass-slot--empty" onClick={() => goTo(p)} title={`Go to ${p.name ?? p.label}`}>
                      <span className="pass-slot-name">{p.name ?? p.label}</span>
                      <span className="pass-slot-go">GO ▸</span>
                    </button>
                  ),
                )}
              </div>
            </section>
          ))}
        </div>
      </div>
    </Sheet>
  )
}

// --- story card at landmarks ----------------------------------------------------------------------

/** The real place on a map, more to read, anything to book: opens in a new tab (the Maps app on a phone). */
function PlaceLinks({ p, keyHint }: { p: Place; keyHint?: boolean }) {
  const links = placeLinks(p)
  if (!links.length) return null
  return (
    <div className="nm-links">
      {links.map((l) => (
        <a key={l.kind} className={`nm-link nm-link--${l.kind}`} href={l.url} target="_blank" rel="noopener noreferrer">
          {l.label} ↗{keyHint && l.kind === 'map' && <span className="keycap">O</span>}
        </a>
      ))}
    </div>
  )
}

export function StoryCard() {
  const phase = useGame((s) => s.phase)
  const landmark = useGame((s) => s.landmark)
  const district = useGame((s) => s.district)
  const busy = useGame((s) => !!s.openId || s.searchOpen || s.paused || !!s.travel)
  const panel = useNammuru((s) => s.panel)
  const told = useNammuru((s) => s.told)
  const [shown, setShown] = useState<Place | null>(null)
  const [held, setHeld] = useState(false)

  // one story at a time: 9 s, or 15 s when it has a map or more to read (time to reach for the link)
  const hide = useRef(0)
  const toldAt = useRef(0)
  const lasts = (p: Place) => (placeLinks(p).length ? 15000 : 9000)
  const show = (p: Place) => {
    setShown(p)
    setHeld(false)
    clearTimeout(hide.current)
    hide.current = window.setTimeout(() => setShown(null), lasts(p))
  }
  useEffect(() => () => clearTimeout(hide.current), [])
  // a finger or pointer on the links keeps the card; letting go gives it a few more seconds
  const hold = () => {
    clearTimeout(hide.current)
    setHeld(true)
  }
  const release = () => {
    clearTimeout(hide.current)
    hide.current = window.setTimeout(() => setShown(null), 3500)
  }
  // O opens the map for the card you're reading (with the mouse captured, the link can't be clicked)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyO' || e.repeat || !shown || (e.target instanceof HTMLElement && e.target.closest('input, textarea'))) return
      const map = placeLinks(shown).find((l) => l.kind === 'map')
      if (map) window.open(map.url, '_blank', 'noopener')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shown])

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
    <div
      className={`nm-story-card${held ? ' nm-story-card--held' : ''}`}
      key={shown.id}
      style={{ animationDuration: `${lasts(shown)}ms` }}
    >
      <span className={`nm-kind nm-kind--${shown.kind}`}>{KIND_LABEL[shown.kind]}</span>
      <h4 className="nm-story-title">{shown.name ?? shown.label}</h4>
      {shown.kn && (
        <p className="nm-kn" lang="kn">
          {shown.kn}
        </p>
      )}
      <p className="nm-story">{shown.story}</p>
      <div onPointerEnter={hold} onPointerDown={hold} onPointerLeave={release}>
        <PlaceLinks p={shown} keyHint={!isTouch} />
      </div>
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
  const waiting = useWaiting()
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
    } catch (e) {
      const code = (e as { code?: string })?.code
      useGame.getState().showToast(code === 'slow_down' ? 'EASY · TRY AGAIN IN A MINUTE' : 'COULDN’T POST · TRY AGAIN', 'bad')
    }
    setSending(false)
  }

  const info = districtInfo(district)
  const canPost = state === 'member' && !!me
  return (
    <Sheet title={`${info.title} KATTE`} kn="ಕಟ್ಟೆ · the town square">
      <p className="nm-lede">
        The katte is where the street talks. {WEB ? 'Anyone walking by can read it; residents post.' : 'Everyone with the link reads it; residents post.'}
      </p>
      <div className="nm-scroll nm-msgs" ref={list}>
        {err === 'signed-out' ? (
          <p className="nm-empty">{WEB || BACKEND === null ? 'The katte opens once the city is connected.' : 'Open this link signed in to Claude to read the katte.'}</p>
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
        <p className="nm-note">
          {waiting
            ? 'You can post here once your card is approved.'
            : state === 'member'
              ? 'Make your resident card to post here (V).'
              : WEB
                ? 'Residents post here. Press V to move in.'
                : 'Residents post here. You’re reading along.'}
        </p>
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

// --- the work wall ----------------------------------------------------------------------------------

const KIND_COLOUR: Record<string, string> = {
  design: '#E0533D',
  code: '#2F6B8F',
  product: '#7A4FB5',
  film: '#1F8A70',
  writing: '#B8842A',
  art: '#C2407A',
  other: '#5A6275',
}
const kindLabel = (k: string) => WORK_KINDS.find((x) => x.id === k)?.label ?? 'Other'
const domainOf = (link: string) => {
  try {
    return new URL(link).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

/** Walk (or travel) to a resident: to where they're walking now, else to their spot. */
export function findResident(id: string) {
  const s = useNammuru.getState()
  const r = s.residents.find((x) => x.id === id)
  const g = useGame.getState()
  const where = (s.here[id] as DistrictId | undefined) ?? (r ? homeDistrict(r.location) : g.district)
  openPanel(null)
  if (where !== g.district) g.startTravel(where, id)
  else g.track(id)
}

function WorkCard({ w, who }: { w: Work; who: Resident }) {
  const { uid, me, state } = useNammuru.getState()
  const mine = who.id === uid
  return (
    <article className="nm-work">
      <a className="nm-work-cover" href={w.link} target="_blank" rel="noopener noreferrer" style={{ ['--k' as string]: KIND_COLOUR[w.kind] }}>
        <span className="nm-work-kind">{kindLabel(w.kind)}</span>
        <span className="nm-work-title">{w.title}</span>
        <span className="nm-work-domain">{domainOf(w.link)} ↗</span>
      </a>
      {w.line && <p className="nm-work-line">{w.line}</p>}
      <div className="nm-work-by">
        <Face id={who.id} name={who.name} size={24} />
        <span className="nm-work-name">
          {mine ? 'You' : who.name}
          <em>{ago(w.t)}</em>
        </span>
        {!mine && (
          <span className="nm-work-acts">
            <button className="pp-btn slant" onClick={() => findResident(who.id)} title={`Walk to ${who.name}`}>
              <span className="unslant">FIND</span>
            </button>
            {state === 'member' && me && (
              <button
                className="pp-btn slant"
                onClick={() => {
                  // the website: hi goes through their card (a request they can accept); the Claude link: straight to a chat
                  if (WEB) {
                    openPanel(null)
                    useGame.getState().openProfile(who.id)
                  } else openPanel('chats', who.id)
                }}
              >
                <span className="unslant">SAY HI</span>
              </button>
            )}
          </span>
        )}
      </div>
    </article>
  )
}

function ShareWork({ onDone }: { onDone: () => void }) {
  const me = useNammuru((s) => s.me)
  const [title, setTitle] = useState('')
  const [link, setLink] = useState('')
  const [line, setLine] = useState('')
  const [kind, setKind] = useState<WorkKind>('design')
  const [err, setErr] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  if (!me) return null
  const full = me.work.length >= MAX_WORK
  const save = async () => {
    const url = link.trim().startsWith('http') ? link.trim() : `https://${link.trim()}`
    if (!title.trim()) return setErr('Give it a title.')
    if (!/^https:\/\/[^\s.]+\.[^\s]+$/i.test(url)) return setErr('Add a link that starts with https:// (Behance, Dribbble, GitHub, Figma, YouTube, your site…).')
    setSaving(true)
    setErr(null)
    try {
      const item: Work = { id: Math.random().toString(36).slice(2, 10), title: title.trim().slice(0, 80), link: url.slice(0, 300), kind, line: line.trim().slice(0, 160), t: Date.now() }
      await saveWork([item, ...me.work].slice(0, MAX_WORK))
      useGame.getState().showToast('ON THE WALL · EVERYONE IN THE CITY CAN SEE IT', 'good')
      onDone()
    } catch {
      setErr('Couldn’t save it. Check your connection and try again.')
    }
    setSaving(false)
  }
  return (
    <div className="nm-share">
      {full && <p className="nm-note">You have {MAX_WORK} pieces up. Take one down to add another.</p>}
      <label className="nm-field">
        <span>TITLE</span>
        <input value={title} maxLength={80} placeholder="Redesigning the KSRTC ticket app" onChange={(e) => setTitle(e.target.value)} autoFocus />
      </label>
      <label className="nm-field">
        <span>LINK</span>
        <input value={link} maxLength={300} placeholder="https://www.behance.net/…" inputMode="url" onChange={(e) => setLink(e.target.value)} />
      </label>
      <label className="nm-field">
        <span>ONE LINE ABOUT IT · OPTIONAL</span>
        <input value={line} maxLength={160} placeholder="What it is, what you’d like feedback on" onChange={(e) => setLine(e.target.value)} />
      </label>
      <div className="nm-filters nm-filters--tight">
        {WORK_KINDS.map((k) => (
          <button key={k.id} className={`chip slant${kind === k.id ? ' chip--on' : ''}`} onClick={() => setKind(k.id)}>
            <span className="unslant chip-name">{k.label.toUpperCase()}</span>
          </button>
        ))}
      </div>
      {err && <p className="nm-err">{err}</p>}
      <div className="nm-share-acts">
        <button className="pp-btn slant" onClick={onDone}>
          <span className="unslant">CANCEL</span>
        </button>
        <button className="btn-primary slant" disabled={saving || full} onClick={save}>
          <span className="unslant">{saving ? 'SAVING…' : 'PUT IT ON THE WALL ▸'}</span>
        </button>
      </div>
    </div>
  )
}

function WorkWall() {
  const residents = useNammuru((s) => s.residents)
  const state = useNammuru((s) => s.state)
  const me = useNammuru((s) => s.me)
  const waiting = useWaiting()
  const [kind, setKind] = useState<'all' | WorkKind>('all')
  const [sharing, setSharing] = useState(false)
  const all = residents
    .flatMap((r) => r.work.map((w) => ({ w, who: r })))
    .filter((x) => kind === 'all' || x.w.kind === kind)
    .sort((a, b) => b.w.t - a.w.t)
  const remove = async (id: string) => {
    if (!me) return
    try {
      await saveWork(me.work.filter((w) => w.id !== id))
    } catch {
      useGame.getState().showToast('COULDN’T TAKE IT DOWN · TRY AGAIN', 'bad')
    }
  }
  return (
    <Sheet title="WORK WALL" kn="ನಮ್ಮ ಕೆಲಸ · what Mysuru is making" wide>
      <p className="nm-lede">Projects, case studies, repos, reels. Open one, then find the person in the city and talk about it.</p>
      {state === 'member' && me && !sharing && (
        <div className="nm-share-cta">
          <button className="btn-primary slant" onClick={() => setSharing(true)}>
            <span className="unslant">SHARE YOUR WORK +</span>
          </button>
          {me.work.length > 0 && (
            <span className="nm-mine">
              Yours on the wall:{' '}
              {me.work.map((w) => (
                <span key={w.id} className="nm-mine-one">
                  {w.title}
                  <button onClick={() => remove(w.id)} aria-label={`Take down ${w.title}`} title="Take it down">
                    ✕
                  </button>
                </span>
              ))}
            </span>
          )}
        </div>
      )}
      {state === 'member' && !me && (
        <p className="nm-note">{waiting ? 'You can share your work here once your card is approved.' : 'Move in first (V), then share your work here.'}</p>
      )}
      {WEB && state === 'visitor' && <p className="nm-note">Residents share their work here. Press V to move in.</p>}
      {sharing && <ShareWork onDone={() => setSharing(false)} />}
      {!sharing && (
        <>
          <div className="nm-filters">
            {[{ id: 'all' as const, label: 'ALL' }, ...WORK_KINDS.map((k) => ({ id: k.id, label: k.label.toUpperCase() }))].map((k) => (
              <button key={k.id} className={`chip slant${kind === k.id ? ' chip--on' : ''}`} onClick={() => setKind(k.id)}>
                <span className="unslant chip-name">{k.label}</span>
              </button>
            ))}
          </div>
          <div className="nm-scroll nm-wall">
            {all.length === 0 ? (
              <p className="nm-empty">{kind === 'all' ? 'Nothing on the wall yet. Be the first: a project, a case study, a repo, a reel.' : 'Nothing of this kind yet.'}</p>
            ) : (
              all.map(({ w, who }) => <WorkCard key={`${who.id}:${w.id}`} w={w} who={who} />)
            )}
          </div>
        </>
      )}
    </Sheet>
  )
}

/** A resident's shared work, in their card. */
export function WorkList({ id }: { id: string }) {
  const r = useNammuru((s) => s.residents.find((x) => x.id === id))
  if (!r?.work.length) return null
  return (
    <section className="pp-section">
      <h3>WORK</h3>
      <ul className="pp-work">
        {r.work.map((w) => (
          <li key={w.id}>
            <a href={w.link} target="_blank" rel="noopener noreferrer">
              <span className="pp-work-kind" style={{ background: KIND_COLOUR[w.kind] }}>
                {kindLabel(w.kind)}
              </span>
              <b>{w.title}</b>
              <em>{domainOf(w.link)} ↗</em>
            </a>
            {w.line && <p>{w.line}</p>}
          </li>
        ))}
      </ul>
    </section>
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
  if (phase !== 'play') return blink ? <div key={blink} className="nm-blink" /> : null
  return (
    <>
      {blink > 0 && <div key={blink} className="nm-blink" />}
      {panel === 'walk' && <WalkGuide />}
      {panel === 'katte' && <Katte />}
      {panel === 'chats' && !WEB && <Chats />}
      {panel === 'work' && <WorkWall />}
      {panel === 'passport' && <Passport />}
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

