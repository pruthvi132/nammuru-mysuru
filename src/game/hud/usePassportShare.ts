'use client'

import { useEffect, useRef, useState } from 'react'
import { useDirectory } from '../people/directory'
import { STAMPABLE, usePassport } from '../passport'
import { makePassportCard, makeProfileCard, sharePassportCard, shareProfileCard, type CardHolder, type ShareResult } from '../passportCard'
import { portraitFor } from './Portraits'
import type { ProfileRow } from '@/lib/supabase'

/** Your own row as the holder of the passport (null without a profile: the card is just the stamps). */
export function holderOf(me: ProfileRow | null): Omit<CardHolder, 'photo'> | null {
  if (!me) return null
  return {
    id: me.id,
    name: me.name,
    role: me.role,
    company: me.company ?? undefined,
    location: me.location,
    college: me.college || undefined,
    character: me.character,
    openToWork: me.open_to_work,
    since: Date.parse(me.created_at) || undefined,
  }
}

async function withPhoto(h: Omit<CardHolder, 'photo'>): Promise<CardHolder> {
  return { ...h, photo: await portraitFor(h.character) }
}

/**
 * A share card drawn in the background while something that shows it is open (and again when what's on it changes),
 * so SHARE can open the phone's share sheet straight away: iPhones only allow that right after the tap.
 */
function useCardShare(active: boolean, key: string, make: () => Promise<Blob | null>, send: (card: Blob) => Promise<ShareResult>) {
  const [note, setNote] = useState<string | null>(null)
  const card = useRef<Blob | null>(null)
  const latest = useRef({ make, send })
  latest.current = { make, send }

  useEffect(() => {
    if (!active) return
    let live = true
    card.current = null
    latest.current
      .make()
      .then((b) => {
        if (live) card.current = b
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [active, key])

  const share = async () => {
    setNote(null)
    let blob = card.current
    if (!blob) {
      setNote('MAKING YOUR CARD…')
      blob = await latest.current.make().catch(() => null)
    }
    if (!blob) return setNote('COULDN’T MAKE THE CARD. TRY AGAIN.')
    const r = await latest.current.send(blob)
    setNote(r === 'saved' ? 'SAVED: POST IT TO YOUR STORY' : r === 'failed' ? 'COULDN’T SHARE THE CARD. TRY AGAIN.' : null)
  }
  return { share, note }
}

/** Your passport: the photo page above your stamps (just the stamps without a profile). */
export function usePassportShare(active = true) {
  const stamps = usePassport((s) => s.stamps)
  const me = useDirectory((s) => s.me)
  const key = JSON.stringify([stamps, holderOf(me)])
  return useCardShare(
    active,
    key,
    async () => {
      const h = holderOf(useDirectory.getState().me)
      return makePassportCard(usePassport.getState().stamps, h ? await withPhoto(h) : null)
    },
    (card) => {
      const now = usePassport.getState().stamps
      return sharePassportCard(card, STAMPABLE.filter((p) => now[p.id]).length)
    },
  )
}

/** Your profile: the photo page on its own. */
export function useProfileShare(active = true) {
  const me = useDirectory((s) => s.me)
  const key = JSON.stringify(holderOf(me))
  return useCardShare(
    active && !!me,
    key,
    async () => {
      const h = holderOf(useDirectory.getState().me)
      return h ? makeProfileCard(await withPhoto(h)) : null
    },
    async (card) => {
      const h = holderOf(useDirectory.getState().me)
      return h ? shareProfileCard(card, h) : 'failed'
    },
  )
}
