import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import { HOSTED } from '@/lib/hosting'
import { BOUNDS } from './layout'
import { PLACES, placeByLabel, type Place } from './nammuru/places'
import { useDirectory } from './people/directory'
import type { DistrictId } from './districts/registry'

// The Mysuru passport: a stamp for every place in the walk guide you've actually been to.
// Kept on the device for everyone; residents' stamps also go to public.passports, so they follow them to a new phone.

/** Place id → when it was stamped (ms). */
export type Stamps = Record<string, number>

/** The places you can collect: everything the walk guide lists. */
export const STAMPABLE: Place[] = PLACES.filter((p) => !p.quiet)
const KNOWN = new Set(STAMPABLE.map((p) => p.id))
const KEY = 'nm.passport'

/** Only stamps for places that still exist, with a time. */
export const cleanStamps = (s: unknown): Stamps =>
  s && typeof s === 'object' && !Array.isArray(s)
    ? Object.fromEntries(Object.entries(s as Record<string, unknown>).filter(([k, v]) => KNOWN.has(k) && typeof v === 'number' && v > 0)) as Stamps
    : {}

/** Two passports as one: every stamp from either, each at the earliest time it was got. */
export function mergeStamps(a: Stamps, b: Stamps): Stamps {
  const out: Stamps = { ...a }
  for (const [k, v] of Object.entries(b)) out[k] = Math.min(out[k] ?? Infinity, v)
  return out
}

function read(): Stamps {
  try {
    return cleanStamps(JSON.parse(localStorage.getItem(KEY) || '{}'))
  } catch {
    return {}
  }
}

function write(s: Stamps) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* storage unavailable: the stamps last until the tab closes */
  }
}

type PassportState = {
  stamps: Stamps
  /** The stamp just got, for the toast. */
  fresh: { id: string; at: number } | null
  /** Stamp a place; false if it was already stamped or isn't in the guide. */
  stamp: (id: string) => boolean
  merge: (other: Stamps) => Stamps
}

export const usePassport = create<PassportState>((set, get) => ({
  stamps: typeof window === 'undefined' ? {} : read(),
  fresh: null,
  stamp: (id) => {
    if (!KNOWN.has(id) || get().stamps[id]) return false
    const at = Date.now()
    const stamps = { ...get().stamps, [id]: at }
    set({ stamps, fresh: { id, at } })
    write(stamps)
    push()
    return true
  },
  merge: (other) => {
    const stamps = mergeStamps(get().stamps, cleanStamps(other))
    set({ stamps })
    write(stamps)
    return stamps
  },
}))

/**
 * The guide places you're at, best first: the one whose viewing spot you're standing on (where the guide's GO puts
 * you; it covers the few landmarks drawn past the walkable edge, like the palace elephant), then the landmark you're
 * inside, then any viewing spot close by. The watcher stamps the first you don't have yet.
 */
export function placesHere(district: DistrictId, landmark: string, pos: { x: number; z: number } | null): Place[] {
  const near: [Place, number][] = []
  if (pos)
    for (const p of STAMPABLE) {
      if (p.district !== district) continue
      const sx = Math.min(BOUNDS, Math.max(-BOUNDS, p.stand[0]))
      const sz = Math.min(BOUNDS, Math.max(-BOUNDS, p.stand[1]))
      const d = Math.hypot(sx - pos.x, sz - pos.z)
      if (d < 4) near.push([p, d])
    }
  near.sort((a, b) => a[1] - b[1])
  const at = placeByLabel(district, landmark)
  const out = [...near.filter(([, d]) => d < 2).map(([p]) => p), ...(at && KNOWN.has(at.id) ? [at] : []), ...near.map(([p]) => p)]
  return out.filter((p, i) => out.indexOf(p) === i)
}

// --- residents: keep the passport on the server too ----------------------------------------------------

let pushTimer = 0
function push() {
  if (typeof window === 'undefined') return
  clearTimeout(pushTimer)
  pushTimer = window.setTimeout(() => void save(), 1500)
}

async function save() {
  const me = useDirectory.getState().me
  if (HOSTED || !supabase || !me) return
  await supabase
    .from('passports')
    .upsert({ user_id: me.id, stamps: usePassport.getState().stamps, updated_at: new Date().toISOString() })
}

let pulledFor: string | null = null
/** Once per signed-in resident: bring their saved stamps in, and send up any this device collected first. */
export async function syncPassport() {
  const me = useDirectory.getState().me
  if (HOSTED || !supabase || !me || pulledFor === me.id) return
  pulledFor = me.id
  const { data, error } = await supabase.from('passports').select('stamps').eq('user_id', me.id).maybeSingle()
  if (error) {
    pulledFor = null
    return
  }
  const saved = cleanStamps(data?.stamps)
  const merged = usePassport.getState().merge(saved)
  if (Object.keys(merged).length > Object.keys(saved).length) void save()
}
