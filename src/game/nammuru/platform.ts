import { create } from 'zustand'
import { HOSTED } from '@/lib/hosting'
import { supabase, type ProfileRow } from '@/lib/supabase'
import { place, refreshDirectory, rowToProfile, useDirectory } from '../people/directory'
import { useConnect } from '../connect'
import { player } from '../people/bodies'
import { useGame } from '../store'
import { addRemote, pushSample, remotes } from '../net/remotes'
import { useNet } from '../net/useNet'
import { BOUNDS } from '@shared/net/config'

// NAMMURU: the city's social layer. Two backends behind one set of functions:
//   'claude'   — the hosted build (Claude sign-in, the artifact's db and room), described below.
//   'supabase' — the website: email-code sign-in, profiles/katte tables and Realtime (see the Supabase section).
// The Claude backend:
//   user  — who's viewing (their id; names never stored)
//   db    — residents/<uid>  each resident's card (everyone reads; each writes their own)
//           katte/<uid>      what a resident said at the katte, {lines: [{d: district, x, t}]} (everyone reads; each writes own)
//           talk/<uid>       a resident's sent chats {to: [ids], msgs: {id: [{x, t}]}} (residents read; each writes own)
//   Every document is written only by the person it belongs to (db rules: path/{self}), so nobody can edit
//   anyone else's words; the artifact's owner can still tidy up.
//   room  — live positions of everyone in the city right now (presence, never stored)

/** Which backend this build uses (null: neither is configured; the city is a guest walk-through). */
export const BACKEND: 'claude' | 'supabase' | null = HOSTED ? 'claude' : supabase ? 'supabase' : null

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any

/** A piece of work a resident shares: a link out, with a title and a line about it. */
export type Work = {
  id: string
  title: string
  link: string
  kind: WorkKind
  line: string
  t: number
}
export type WorkKind = 'design' | 'code' | 'product' | 'film' | 'writing' | 'art' | 'other'
export const WORK_KINDS: { id: WorkKind; label: string }[] = [
  { id: 'design', label: 'Design' },
  { id: 'code', label: 'Code' },
  { id: 'product', label: 'Product' },
  { id: 'film', label: 'Film & photo' },
  { id: 'writing', label: 'Writing' },
  { id: 'art', label: 'Art' },
  { id: 'other', label: 'Other' },
]
export const MAX_WORK = 6

export type Resident = {
  id: string
  name: string
  role: string
  company: string
  building: string
  previously: string
  college: string
  work: Work[]
  location: string
  spot: string
  character: string
  skills: string[]
  links: { portfolio?: string; linkedin?: string; x?: string }
  openToWork: boolean
  note: { emoji: string; text: string } | null
  joinedAt: number
  updatedAt: number
}

export type ChatLine = { from: string; to: string; x: string; t: number }
export type KatteLine = { id: string; uid: string; x: string; t: number }

type State = {
  state: 'off' | 'connecting' | 'signed-out' | 'visitor' | 'member'
  uid: string | null
  me: Resident | null
  residents: Resident[]
  /** ids of residents in the city right now, and where */
  here: Record<string, string>
  panel: null | 'katte' | 'chats' | 'walk' | 'work' | 'passport' | 'map'
  chatWith: string | null
  /** talk docs: mine, and everyone who has written to me */
  talk: Record<string, { to: string[]; msgs: Record<string, { x: string; t: number }[]> }>
  seen: Record<string, number>
  /** everyone's katte lines by resident; null until the first read */
  katte: Record<string, { d: string; x: string; t: number }[]> | null
  katteError: string | null
  /** you've posted at a katte from this browser (a Day Zero mission) */
  posted: boolean
  /** signed in on the website with an application or card waiting for approval */
  waiting: boolean
  /** a fast-travel cut: the time it happened (drives a short fade) */
  blink: number
  /** the place whose story to show after a jump, and when */
  told: { id: string; at: number } | null
  error: string | null
}

export const useNammuru = create<State>(() => ({
  state: 'off',
  uid: null,
  me: null,
  residents: [],
  here: {},
  panel: null,
  chatWith: null,
  talk: {},
  seen: readSeen(),
  waiting: false,
  blink: 0,
  told: null,
  posted: readFlag('nammuru.posted'),
  katte: null,
  katteError: null,
  error: null,
}))

let db: Any = null
let user: Any = null
let room: Any = null
let started = false

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const https = (v: unknown) => {
  const s = str(v, 300)
  return /^https:\/\//i.test(s) ? s : undefined
}

/** Shared data is untrusted: keep only well-formed fields, at sane lengths. */
function sanitize(id: string, d: Record<string, unknown>): Resident {
  const links = (d.links ?? {}) as Record<string, unknown>
  const note = d.note as Record<string, unknown> | null
  return {
    id,
    name: str(d.name, 40) || 'NEW RESIDENT',
    role: str(d.role, 60),
    company: str(d.company, 60),
    building: str(d.building, 120),
    previously: str(d.previously, 80),
    college: str(d.college, 80),
    work: readWork(d.work),
    location: str(d.location, 40) || 'Palace Quarter',
    spot: str(d.spot, 40),
    character: str(d.character, 40) || 'designer',
    skills: Array.isArray(d.skills) ? d.skills.map((s) => str(s, 30)).filter(Boolean).slice(0, 6) : [],
    links: { portfolio: https(links.portfolio), linkedin: https(links.linkedin), x: https(links.x) },
    openToWork: d.openToWork === true,
    note: note && (str(note.text, 80) || str(note.emoji, 8)) ? { emoji: str(note.emoji, 8), text: str(note.text, 80) } : null,
    joinedAt: typeof d.joinedAt === 'number' ? d.joinedAt : Date.now(),
    updatedAt: typeof d.updatedAt === 'number' ? d.updatedAt : Date.now(),
  }
}

function readWork(v: unknown): Work[] {
  if (!Array.isArray(v)) return []
  const kinds = new Set(WORK_KINDS.map((k) => k.id))
  return (v as Record<string, unknown>[])
    .map((w) => ({
      id: str(w?.id, 24) || Math.random().toString(36).slice(2, 10),
      title: str(w?.title, 80),
      link: https(w?.link) ?? '',
      kind: (kinds.has(w?.kind as WorkKind) ? w.kind : 'other') as WorkKind,
      line: str(w?.line, 160),
      t: typeof w?.t === 'number' ? w.t : 0,
    }))
    .filter((w) => w.title && w.link)
    .slice(0, MAX_WORK)
}

/** A resident as the directory's row shape, so the city's own people code places and draws them. */
function toRow(r: Resident): ProfileRow {
  return {
    id: r.id,
    name: r.name,
    role: r.role,
    company: r.company || null,
    location: r.location,
    building: r.building || null,
    previously: r.previously || null,
    open_to_work: r.openToWork,
    skills: r.skills,
    portfolio: r.links.portfolio ?? null,
    linkedin: r.links.linkedin ?? null,
    x: r.links.x ?? null,
    character: r.character,
    spot: r.spot,
    status: 'approved',
    note_text: r.note?.text ?? null,
    note_emoji: r.note?.emoji ?? null,
    note_expires_at: null,
    created_at: new Date(r.joinedAt).toISOString(),
  } as unknown as ProfileRow
}

const openedAt = Date.now()
const seenWork = new Set<string>()

function applyResidents(list: Resident[]) {
  const { uid } = useNammuru.getState()
  // someone shared new work while you're here: say so once
  for (const r of list)
    for (const w of r.work) {
      const key = `${r.id}:${w.id}`
      if (seenWork.has(key)) continue
      seenWork.add(key)
      if (r.id !== uid && w.t > openedAt) useGame.getState().showToast(`${r.name.toUpperCase()} SHARED NEW WORK · PRESS B`, 'info')
    }
  const me = list.find((r) => r.id === uid) ?? null
  const rows = list.map(toRow)
  const slots = place(rows)
  const byId = new Map(list.map((r) => [r.id, r]))
  useNammuru.setState({ residents: list, me })
  useDirectory.setState({
    real: rows
      .filter((r) => r.id !== uid)
      .map((r) => ({ ...rowToProfile(r, slots.get(r.id)!), college: byId.get(r.id)?.college || undefined, work: byId.get(r.id)?.work ?? [] })),
    me: me ? toRow(me) : null,
    userId: uid,
    loaded: true,
    error: null,
  })
}

export async function startNammuru() {
  if (started || typeof window === 'undefined') return
  if (BACKEND === 'supabase') return startSupabaseCity()
  if (!HOSTED) return
  started = true
  const c = (window as Any).claude
  if (!c?.use) return useNammuru.setState({ state: 'off' })
  useNammuru.setState({ state: 'connecting' })
  ;[user, db, room] = await Promise.all([c.use('user'), c.use('db'), c.use('room')].map((p: Promise<Any>) => p.catch(() => null)))
  if (!db) return useNammuru.setState({ state: 'signed-out' })
  // someone here by a public link has the db (read only) but no user: they walk and read along
  const uid: string | null = user ? await user.id().catch(() => null) : null
  const can: boolean | null = user ? await (user.can?.('data.write') ?? Promise.resolve(null)).catch(() => null) : false
  useNammuru.setState({ uid, state: uid && can !== false ? 'member' : 'visitor' })

  const slow = setTimeout(() => useNammuru.setState({ error: 'slow' }), 10000)
  db.collection('residents').onSnapshot(
    (snap: Any) => {
      clearTimeout(slow)
      if (!snap.metadata?.fromCache) useNammuru.setState({ error: null })
      applyResidents(snap.docs.filter((d: Any) => d.exists).map((d: Any) => sanitize(d.id, d.data() ?? {})))
    },
    (e: Any) => {
      clearTimeout(slow)
      useNammuru.setState({ error: e?.code ?? 'unavailable' })
    },
  )
  watchKatteAll()
  if (uid && can !== false) watchTalk()
  if (room) startRoom()
}

// --- your card ---------------------------------------------------------------------------------

let writing: Promise<unknown> = Promise.resolve()
/** One write at a time per document. */
const queue = <T>(f: () => Promise<T>) => (writing = writing.then(f, f)) as Promise<T>

export async function saveCard(card: Omit<Resident, 'id' | 'joinedAt' | 'updatedAt'>) {
  const { uid, me } = useNammuru.getState()
  if (!db || !uid) throw new Error('not signed in')
  const body = { ...card, joinedAt: me?.joinedAt ?? Date.now(), updatedAt: Date.now() }
  await queue(() => db.doc(`residents/${uid}`).set(JSON.parse(JSON.stringify(body))))
}

/** Replace your list of shared work (newest first). */
export async function saveWork(work: Work[]) {
  if (BACKEND === 'supabase') return saveWorkSupabase(work)
  const { uid, me } = useNammuru.getState()
  if (!db || !uid || !me) throw new Error('no card')
  const clean = JSON.parse(JSON.stringify(work.slice(0, MAX_WORK)))
  useNammuru.setState({ me: { ...me, work: clean } })
  await queue(() => db.doc(`residents/${uid}`).update({ work: clean, updatedAt: Date.now() }))
}

// --- live city (room presence) --------------------------------------------------------------------

const ANIM_ID: Record<string, 0 | 1 | 2> = { idle: 0, walk: 1, run: 2 }
const clampPos = (v: unknown) => (typeof v === 'number' && isFinite(v) ? Math.max(-BOUNDS, Math.min(BOUNDS, v)) : 0)

function startRoom() {
  let last = 0
  let sent = ''
  const tick = () => {
    requestAnimationFrame(tick)
    const now = performance.now()
    if (now - last < 120) return
    last = now
    const s = useNammuru.getState()
    const g = useGame.getState()
    // only residents with a card walk the live city; visitors stay invisible
    if (!s.me || g.phase !== 'play' || g.travel || !player.pos) {
      if (sent) room.presence({ p: null }).catch(() => {})
      sent = ''
      return
    }
    const p = { d: g.district, x: +player.pos.x.toFixed(2), z: +player.pos.z.toFixed(2), y: +player.facing.toFixed(2), a: player.anim }
    const k = JSON.stringify(p)
    if (k === sent) return
    sent = k
    room.presence({ p }).catch(() => {})
  }
  tick()
  room.onPeers(
    (ch: Any) => {
      const district = useGame.getState().district
      const here: Record<string, string> = {}
      const live = new Set<string>()
      for (const peer of ch.peers as Any[]) {
        const p = peer.presence?.p
        if (peer.isMe || !peer.by || !p || typeof p.d !== 'string') continue
        here[peer.by] = p.d
        if (p.d === district) live.add(peer.by)
      }
      for (const peer of [...(ch.joined as Any[]), ...(ch.updated as Any[])]) {
        const p = peer.presence?.p
        if (peer.isMe || !peer.by || !live.has(peer.by) || !p) continue
        addRemote(peer.by)
        pushSample(peer.by, clampPos(p.x), clampPos(p.z), typeof p.y === 'number' ? p.y : 0, ANIM_ID[p.a] ?? 0, false)
      }
      for (const id of remotes.keys()) if (!live.has(id)) pushSample(id, 0, 0, 0, 0, true)
      useNet.setState({ status: 'live', live, online: here, hereNow: live.size })
      useNammuru.setState({ here })
    },
    () => {},
  )
}

// --- the Katte (town square per district) ---------------------------------------------------------

type KatteDoc = { d: string; x: string; t: number; id?: string }[]

/** Everyone's katte lines, by resident (one subscription for every district). */
function watchKatteAll() {
  db.collection('katte').onSnapshot(
    (snap: Any) => {
      const katte: Record<string, KatteDoc> = {}
      for (const d of snap.docs) {
        if (!d.exists) continue
        const v = d.data() ?? {}
        const lines = Array.isArray(v.lines) ? (v.lines as Record<string, unknown>[]) : []
        katte[d.id] = lines
          .map((l) => ({ d: str(l?.d, 40), x: str(l?.x, 280), t: typeof l?.t === 'number' ? l.t : 0 }))
          .filter((l) => l.x && l.d)
      }
      useNammuru.setState({ katte, katteError: null })
    },
    (e: Any) => useNammuru.setState({ katteError: e?.code ?? 'unavailable' }),
  )
}

/** The katte of one district, oldest first, the last 60 lines. */
export function katteLines(katte: Record<string, KatteDoc> | null, district: string): KatteLine[] | null {
  if (!katte) return null
  const out: KatteLine[] = []
  for (const [uid, lines] of Object.entries(katte))
    lines.forEach((l, i) => l.d === district && out.push({ id: l.id ?? `${uid}:${i}:${l.t}`, uid, x: l.x, t: l.t }))
  return out.sort((a, b) => a.t - b.t).slice(-60)
}

export async function postKatte(district: string, text: string) {
  const { uid } = useNammuru.getState()
  const x = text.trim().slice(0, 280)
  if (!x) return
  if (BACKEND === 'supabase') await postKatteSupabase(district, x)
  else if (!db || !uid) throw new Error('not signed in')
  else await queue(async () => {
    const mine = useNammuru.getState().katte?.[uid] ?? []
    const lines = [...mine, { d: district, x, t: Date.now() }].slice(-40)
    useNammuru.setState((s) => ({ katte: { ...(s.katte ?? {}), [uid]: lines } }))
    await db.doc(`katte/${uid}`).set({ lines })
  })
  if (!useNammuru.getState().posted) {
    useNammuru.setState({ posted: true })
    try {
      localStorage.setItem('nammuru.posted', '1')
    } catch {
      /* storage unavailable: the mission just won't remember */
    }
  }
}

/** Your note above your nameplate, kept on your card. */
export async function saveNote(note: { emoji: string; text: string } | null) {
  const { uid, me } = useNammuru.getState()
  if (!db || !uid || !me) throw new Error('no card')
  await queue(() => db.doc(`residents/${uid}`).update({ note, updatedAt: Date.now() }))
}

// --- 1:1 chats (each resident writes only their own talk doc) ---------------------------------------

function readTalk(d: Record<string, unknown> | undefined) {
  const to = Array.isArray(d?.to) ? (d!.to as unknown[]).map((v) => str(v, 80)).filter(Boolean) : []
  const raw = (d?.msgs ?? {}) as Record<string, unknown>
  const msgs: Record<string, { x: string; t: number }[]> = {}
  for (const k of Object.keys(raw)) {
    const list = Array.isArray(raw[k]) ? (raw[k] as Record<string, unknown>[]) : []
    msgs[k] = list.map((m) => ({ x: str(m?.x, 500), t: typeof m?.t === 'number' ? m.t : 0 })).filter((m) => m.x)
  }
  return { to, msgs }
}

/** Every resident's sent chats (residents can read them; the page shows you only yours and those to you). */
function watchTalk() {
  db.collection('talk').onSnapshot(
    (snap: Any) => {
      const talk: State['talk'] = {}
      for (const d of snap.docs) if (d.exists) talk[d.id] = readTalk(d.data())
      useNammuru.setState({ talk })
    },
    () => {},
  )
}

/** Every line between you and `other`, oldest first. */
export function threadWith(other: string): ChatLine[] {
  const { uid, talk } = useNammuru.getState()
  if (!uid) return []
  const mine = (talk[uid]?.msgs[other] ?? []).map((m) => ({ from: uid, to: other, ...m }))
  const theirs = (talk[other]?.msgs[uid] ?? []).map((m) => ({ from: other, to: uid, ...m }))
  return [...mine, ...theirs].sort((a, b) => a.t - b.t)
}

/** People you have a thread with, latest first. */
export function threads(): { id: string; last: ChatLine; unread: boolean }[] {
  const { uid, talk, seen } = useNammuru.getState()
  // the website's chats are the connections tray (hud/Connections.tsx): request, accept, then talk
  if (!uid || BACKEND === 'supabase') return []
  const ids = new Set<string>([...(talk[uid]?.to ?? []), ...Object.keys(talk).filter((k) => k !== uid && talk[k].msgs[uid]?.length)])
  return [...ids]
    .map((id) => {
      const t = threadWith(id)
      const last = t[t.length - 1]
      return last ? { id, last, unread: last.from === id && last.t > (seen[id] ?? 0) } : null
    })
    .filter(Boolean)
    .sort((a, b) => b!.last.t - a!.last.t) as { id: string; last: ChatLine; unread: boolean }[]
}

export async function sendChat(other: string, text: string) {
  const { uid } = useNammuru.getState()
  if (!db || !uid) throw new Error('not signed in')
  const x = text.trim().slice(0, 500)
  if (!x) return
  await queue(async () => {
    const cur = useNammuru.getState().talk[uid] ?? { to: [], msgs: {} }
    const list = [...(cur.msgs[other] ?? []), { x, t: Date.now() }].slice(-40)
    const body = { to: [...new Set([...cur.to, other])].slice(-200), msgs: { ...cur.msgs, [other]: list } }
    useNammuru.setState((s) => ({ talk: { ...s.talk, [uid]: body } }))
    await db.doc(`talk/${uid}`).set(body)
  })
}

function readFlag(key: string) {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function readSeen(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem('nammuru.seen') || '{}')
  } catch {
    return {}
  }
}
export function markSeen(other: string) {
  const seen = { ...useNammuru.getState().seen, [other]: Date.now() }
  useNammuru.setState({ seen })
  try {
    localStorage.setItem('nammuru.seen', JSON.stringify(seen))
  } catch {
    /* storage unavailable: unread dots just reset next visit */
  }
}

/** A resident's name for display (never the platform's name: residents choose their own). */
export const nameOf = (id: string) => useNammuru.getState().residents.find((r) => r.id === id)?.name || 'Someone'

export const openPanel = (panel: State['panel'], chatWith: string | null = null) => {
  if (panel === 'chats' && BACKEND === 'supabase') {
    // on the website, chats live in the connections tray
    useNammuru.setState({ panel: null, chatWith: null })
    document.exitPointerLock?.()
    return useConnect.getState().openTray()
  }
  useNammuru.setState({ panel, chatWith })
  if (panel) document.exitPointerLock?.()
}

// --- Supabase (the website) -------------------------------------------------------------------------
//   residents — public.profiles, read by the directory (people/directory.ts) and mirrored here
//   work      — profiles.work (jsonb, checked by valid_work); each resident updates their own row
//   katte     — public.katte, posted only through post_katte(); new lines arrive over Realtime
//   live city — a Realtime channel per district for positions, and one presence channel for who's here.
//               Members send; everyone (visitors too) watches. Nothing about it is stored.

const sb = () => supabase!

/** A profile row as a resident card (through sanitize: the row is someone else's words). */
function rowToResident(r: ProfileRow): Resident {
  const expired = r.note_expires_at ? Date.parse(r.note_expires_at) < Date.now() : false
  const joined = Date.parse(r.created_at) || Date.now()
  return sanitize(r.id, {
    name: r.name,
    role: r.role,
    company: r.company ?? '',
    building: r.building ?? '',
    previously: r.previously ?? '',
    college: r.college ?? '',
    work: r.work,
    location: r.location,
    spot: r.spot,
    character: r.character,
    skills: r.skills ?? [],
    links: { portfolio: r.portfolio, linkedin: r.linkedin, x: r.x },
    openToWork: r.open_to_work,
    note: !expired && (r.note_text || r.note_emoji) ? { emoji: r.note_emoji ?? '', text: r.note_text ?? '' } : null,
    joinedAt: joined,
    updatedAt: joined,
  })
}

function startSupabaseCity() {
  started = true
  useNammuru.setState({ state: 'connecting' })
  const sync = () => {
    const d = useDirectory.getState()
    if (!d.loaded) return
    const list = d.rows.map(rowToResident)
    const uid = d.userId
    const me = list.find((r) => r.id === uid) ?? null
    for (const r of list)
      for (const w of r.work) {
        const key = `${r.id}:${w.id}`
        if (seenWork.has(key)) continue
        seenWork.add(key)
        if (r.id !== uid && w.t > openedAt) useGame.getState().showToast(`${r.name.toUpperCase()} SHARED NEW WORK · PRESS B`, 'info')
      }
    useNammuru.setState({
      uid,
      me,
      residents: list,
      // signed in = 'member' (the same word the Claude backend uses for "can make a card");
      // the card itself goes live once it's approved
      state: uid ? 'member' : 'visitor',
      waiting: !!uid && !me && d.me != null,
      error: d.error === 'network' ? 'unavailable' : null,
    })
  }
  useDirectory.subscribe(sync)
  sync()
  void watchKatteSupabase()
  // the Cloudflare room server (net/client.ts) does the live city when it's configured
  if (!process.env.NEXT_PUBLIC_REALTIME_URL) startRoomSupabase()
}

async function saveWorkSupabase(work: Work[]) {
  const { uid, me } = useNammuru.getState()
  if (!uid || !me) throw new Error('no card')
  const clean = JSON.parse(JSON.stringify(work.slice(0, MAX_WORK))) as Work[]
  useNammuru.setState({ me: { ...me, work: clean } })
  const { error } = await sb().from('profiles').update({ work: clean }).eq('id', uid)
  if (error) {
    void refreshDirectory()
    throw error
  }
  await refreshDirectory()
}

type KatteRow = { id: string; user_id: string; district: string; body: string; created_at: string }

function addKatteRow(katte: Record<string, KatteDoc>, r: KatteRow) {
  const mine = katte[r.user_id] ?? []
  if (mine.some((l) => l.id === r.id)) return katte
  const line = { id: r.id, d: str(r.district, 40), x: str(r.body, 280), t: Date.parse(r.created_at) || Date.now() }
  return { ...katte, [r.user_id]: [...mine, line].sort((a, b) => a.t - b.t).slice(-60) }
}

async function watchKatteSupabase() {
  const load = async () => {
    const since = new Date(Date.now() - 45 * 864e5).toISOString()
    const { data, error } = await sb()
      .from('katte')
      .select('id, user_id, district, body, created_at')
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) return useNammuru.setState({ katteError: error.code || 'unavailable' })
    let katte: Record<string, KatteDoc> = {}
    for (const r of [...((data ?? []) as KatteRow[])].reverse()) katte = addKatteRow(katte, r)
    useNammuru.setState({ katte, katteError: null })
  }
  await load()
  sb()
    .channel('katte')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'katte' }, (msg: Any) => {
      const r = msg?.new as KatteRow | undefined
      if (r?.id && r.user_id) useNammuru.setState((s) => ({ katte: addKatteRow(s.katte ?? {}, r) }))
    })
    .subscribe()
  // a line someone took back, or one missed while the tab slept: read again now and then
  setInterval(() => document.visibilityState === 'visible' && void load(), 120_000)
}

async function postKatteSupabase(district: string, x: string) {
  const { data, error } = await sb().rpc('post_katte', { p_district: district, p_body: x })
  if (error) throw error
  const r = data as { ok: boolean; state?: string; line?: KatteRow }
  if (!r?.ok) throw Object.assign(new Error(r?.state ?? 'failed'), { code: r?.state })
  if (r.line) useNammuru.setState((s) => ({ katte: addKatteRow(s.katte ?? {}, r.line!) }))
}

const SEND_MS = 220
const IDLE_MS = 4000

/** Live positions over Realtime: one channel per district (positions) and one for the whole city (who's where). */
function startRoomSupabase() {
  type Pos = { id: string; d: string; x: number; z: number; y: number; a: string }
  let district: string | null = null
  let walk: Any = null
  let walkReady = false
  const here: Record<string, string> = {}
  const live = new Set<string>()
  const seenAt = new Map<string, number>()

  const city = sb().channel('city:who', { config: { presence: { key: Math.random().toString(36).slice(2) } } })
  const readPresence = () => {
    const state = city.presenceState() as Record<string, { id?: string; d?: string }[]>
    for (const k of Object.keys(here)) delete here[k]
    const uid = useNammuru.getState().uid
    for (const metas of Object.values(state))
      for (const m of metas) if (m?.id && m.id !== uid && typeof m.d === 'string') here[m.id] = m.d
    useNammuru.setState({ here: { ...here } })
    useNet.setState({ online: { ...here } })
  }
  city.on('presence', { event: 'sync' }, readPresence).subscribe()

  let tracked = ''
  const trackPresence = (d: string | null) => {
    const uid = useNammuru.getState().uid
    const key = d && uid ? `${uid}|${d}` : ''
    if (key === tracked) return
    tracked = key
    if (key) void city.track({ id: uid, d })
    else void city.untrack()
  }

  const onPos = (msg: Any) => {
    const p = msg?.payload as Pos | undefined
    const uid = useNammuru.getState().uid
    if (!p || typeof p.id !== 'string' || p.id === uid || p.d !== district) return
    // only residents with a card are drawn
    if (!useNammuru.getState().residents.some((r) => r.id === p.id)) return
    seenAt.set(p.id, Date.now())
    if (!live.has(p.id)) {
      live.add(p.id)
      addRemote(p.id)
      useNet.setState({ status: 'live', live: new Set(live), hereNow: live.size })
    }
    pushSample(p.id, clampPos(p.x), clampPos(p.z), typeof p.y === 'number' ? p.y : 0, ANIM_ID[p.a] ?? 0, false)
  }
  const onLeave = (msg: Any) => {
    const id = msg?.payload?.id
    if (typeof id === 'string') drop(id)
  }
  const drop = (id: string) => {
    if (!live.delete(id)) return
    seenAt.delete(id)
    pushSample(id, 0, 0, 0, 0, true)
    useNet.setState({ live: new Set(live), hereNow: live.size })
  }

  const join = (d: string | null) => {
    if (d === district) return
    const uid = useNammuru.getState().uid
    if (walk) {
      if (uid && walkReady) void walk.send({ type: 'broadcast', event: 'leave', payload: { id: uid } })
      void sb().removeChannel(walk)
      walk = null
      walkReady = false
    }
    for (const id of [...live]) drop(id)
    district = d
    if (!d) return useNet.setState({ status: 'off' })
    useNet.setState({ status: 'connecting' })
    walk = sb()
      .channel(`city:${d}`, { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'pos' }, onPos)
      .on('broadcast', { event: 'leave' }, onLeave)
      .subscribe((status: string) => {
        walkReady = status === 'SUBSCRIBED'
        if (walkReady) useNet.setState({ status: 'live' })
      })
  }

  let last = 0
  let sentKey = ''
  let sentAt = 0
  const tick = () => {
    requestAnimationFrame(tick)
    const now = performance.now()
    if (now - last < SEND_MS) return
    last = now
    const g = useGame.getState()
    const s = useNammuru.getState()
    const watching = g.phase === 'play' && !g.travel ? g.district : null
    join(watching)
    // a resident who stopped sending (closed the tab without a goodbye) leaves after a while
    const t = Date.now()
    for (const [id, at] of seenAt) if (t - at > IDLE_MS * 3) drop(id)
    // only residents with an approved card walk the live city; visitors watch
    const pos = player.pos
    const walking = !!(s.me && watching && pos)
    trackPresence(walking ? watching : null)
    if (!walking || !pos || !walkReady || !s.uid) return
    const p: Pos = { id: s.uid, d: watching!, x: +pos.x.toFixed(2), z: +pos.z.toFixed(2), y: +player.facing.toFixed(2), a: player.anim }
    const k = `${p.x},${p.z},${p.y},${p.a}`
    // send when moving; when standing still, a heartbeat now and then so newcomers see you
    if (k === sentKey && t - sentAt < IDLE_MS) return
    sentKey = k
    sentAt = t
    void walk.send({ type: 'broadcast', event: 'pos', payload: p })
  }
  tick()
  window.addEventListener('pagehide', () => {
    const uid = useNammuru.getState().uid
    if (walk && walkReady && uid) void walk.send({ type: 'broadcast', event: 'leave', payload: { id: uid } })
  })
}
