'use client'

import { useEffect, useRef, useState } from 'react'
import { useDirectory } from '../people/directory'
import { STAMPABLE, usePassport } from '../passport'
import { makePassportCard, sharePassportCard, type CardHolder } from '../passportCard'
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

/**
 * The passport share card, drawn in the background as soon as something that shows it opens (and again when a stamp
 * lands or your profile changes), so SHARE can open the phone's share sheet straight away: iPhones only allow that
 * right after the tap.
 */
export function usePassportShare(active = true) {
  const stamps = usePassport((s) => s.stamps)
  const me = useDirectory((s) => s.me)
  const [note, setNote] = useState<string | null>(null)
  const card = useRef<Blob | null>(null)
  const holder = holderOf(me)
  const key = JSON.stringify(holder)

  useEffect(() => {
    if (!active) return
    let live = true
    card.current = null
    const h = holderOf(useDirectory.getState().me)
    ;(async () => {
      const photo = h ? await portraitFor(h.character) : null
      const b = await makePassportCard(usePassport.getState().stamps, h ? { ...h, photo } : null)
      if (live) card.current = b
    })().catch(() => {})
    return () => {
      live = false
    }
  }, [stamps, key, active])

  const share = async () => {
    setNote(null)
    let blob = card.current
    if (!blob) {
      setNote('MAKING YOUR CARD…')
      const h = holderOf(useDirectory.getState().me)
      const photo = h ? await portraitFor(h.character) : null
      blob = await makePassportCard(usePassport.getState().stamps, h ? { ...h, photo } : null).catch(() => null)
    }
    if (!blob) return setNote('COULDN’T MAKE THE CARD. TRY AGAIN.')
    const now = usePassport.getState().stamps
    const got = STAMPABLE.filter((p) => now[p.id]).length
    const r = await sharePassportCard(blob, got)
    setNote(r === 'saved' ? 'SAVED: POST IT TO YOUR STORY' : r === 'failed' ? 'COULDN’T SHARE THE CARD. TRY AGAIN.' : null)
  }
  return { share, note }
}
