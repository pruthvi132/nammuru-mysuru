'use client'

import { useEffect, useState } from 'react'
import { getCharacter } from '../characters/roster'
import { placeLabel } from '../districts/registry'
import { mrz, passportNo, splitName } from '../passportId'
import { STAMPABLE, usePassport } from '../passport'
import { stampDate, wordStampURL } from '../stampArt'
import { usePortrait } from './Portraits'
import { PalaceMark } from './Logo'

/** What a passport page needs to know about someone (a profile, or your own row). */
export type BioPerson = {
  id: string
  name: string
  role: string
  company?: string
  location: string
  college?: string
  character: string
  openToWork?: boolean
  /** When they became a resident (ms). */
  since?: number
  /** A fictional sample person: the page says SPECIMEN, like a sample passport. */
  sample?: boolean
}

const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase())

/** A word stamp pressed onto the page. */
function WordStamp({ text, ink, framed = true, className }: { text: string; ink: string; framed?: boolean; className: string }) {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    wordStampURL(text, ink, framed)
      .then((u) => live && setSrc(u))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [text, ink, framed])
  return src ? <img className={className} src={src} alt={text} draggable={false} /> : null
}

/**
 * The photo page of a Namma Mysuru passport: the character's portrait, their name as a passport writes it, what they
 * do, where they're from, a signature and the two machine-readable lines. Your own page also counts your stamps.
 */
export function PassportBio({
  p,
  own,
  onStamps,
  onShareProfile,
  onSharePassport,
  note,
}: {
  p: BioPerson
  own?: boolean
  onStamps?: () => void
  /** Your own page: share this page as a picture. */
  onShareProfile?: () => void
  /** Your own page: share your passport (this page above your stamps, as a picture). */
  onSharePassport?: () => void
  note?: string | null
}) {
  const photo = usePortrait(p.character)
  const look = getCharacter(p.character)
  const { surname, given } = splitName(p.name)
  const [l1, l2] = mrz(p.id, p.name, p.since)
  const stamps = usePassport((s) => STAMPABLE.filter((x) => s.stamps[x.id]).length)
  const fields: [string, string][] = [
    ['ROLE', [p.role, p.company].filter(Boolean).join(' · ') || '—'],
    ['HOME DISTRICT', placeLabel(p.location)],
    ['STUDIED AT', p.college || '—'],
    ['PLAYS AS', titleCase(look.name)],
    ['RESIDENT SINCE', p.sample ? 'SAMPLE' : p.since ? stampDate(p.since) : '—'],
  ]
  if (own) fields.push(['STAMPS', `${stamps} of ${STAMPABLE.length} places`])

  return (
    <div className="pbio">
      <header className="pbio-top">
        <span className="pbio-mark">
          <PalaceMark />
        </span>
        <span className="pbio-issuer">
          NAMMA MYSURU
          <small lang="kn">ಪಾಸ್‌ಪೋರ್ಟ್</small>
        </span>
        <span className="pbio-doc">
          PASSPORT
          <small>No. {passportNo(p.id)}</small>
        </span>
      </header>

      <div className="pbio-main">
        <div className="pbio-photo" style={{ ['--accent' as string]: look.accent }}>
          {photo ? <img src={photo} alt={`${titleCase(p.name)}'s character`} draggable={false} /> : <span className="pbio-photo-wait" />}
        </div>
        <div className="pbio-names">
          <span className="pbio-k">SURNAME</span>
          <span className="pbio-name">{surname}</span>
          {given && (
            <>
              <span className="pbio-k">GIVEN NAMES</span>
              <span className="pbio-name pbio-name--given">{given}</span>
            </>
          )}
          <span className="pbio-sign" aria-hidden>
            {titleCase(p.name)}
          </span>
          <span className="pbio-k pbio-k--sign">HOLDER’S SIGNATURE</span>
        </div>
      </div>

      <dl className="pbio-fields">
        {fields.map(([k, v]) => (
          <div key={k} className={k === 'ROLE' ? 'pbio-wide' : undefined}>
            <dt className="pbio-k">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {own && (onStamps || onShareProfile || onSharePassport) && (
        <div className="pbio-acts">
          {onShareProfile && (
            <button className="pbio-stamps pbio-share" onClick={onShareProfile}>
              SHARE MY PROFILE ▸
            </button>
          )}
          {onSharePassport && (
            <button className="pbio-stamps" onClick={onSharePassport}>
              SHARE MY PASSPORT ▸
            </button>
          )}
          {onStamps && (
            <button className="pbio-stamps" onClick={onStamps}>
              SEE MY STAMPS ▸
            </button>
          )}
        </div>
      )}
      {note && <p className="pbio-note">{note}</p>}

      <div className="pbio-mrz" aria-label="Machine-readable lines">
        <span>{l1}</span>
        <span>{l2}</span>
      </div>

      {p.openToWork && <WordStamp text="OPEN TO WORK" ink="#23704A" className="pbio-ink pbio-ink--open" />}
      {p.sample && <WordStamp text="SPECIMEN" ink="#A62B24" framed={false} className="pbio-ink pbio-ink--specimen" />}
    </div>
  )
}
