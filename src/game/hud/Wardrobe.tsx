'use client'

import { useEffect, useRef } from 'react'
import { PLAYABLE, genderOf, getCharacter, hasGenders, styleOf, withGender, type Gender } from '../characters/roster'
import { useDirectory } from '../people/directory'
import { saveLook } from '../onboarding'
import { isTyping, requestLook } from '../player/input'
import { useGame } from '../store'
import { closeWardrobe, useWardrobe } from '../wardrobe'
import { isTouch } from '../device'

// The wardrobe bar: every look in one row along the bottom, you in the middle of the screen wearing it.
// ← → (or the arrows, or a tap) try one on; SAVE LOOK keeps it; CANCEL puts your old one back.

/** Open the wardrobe (from the profile panel or the C key). */
export function openWardrobe() {
  const me = useDirectory.getState().me
  if (!me) return
  useWardrobe.setState({ open: true, pick: me.character, gender: genderOf(me.character) ?? 'f' })
  // counts as the profile being open: no walking, no pointer lock, no other panels
  useGame.setState({ profileOpen: true, statusOpen: false, invitesOpen: false })
}

/** Leave the wardrobe and the profile panel together, back to the street. */
function backToStreet() {
  closeWardrobe()
  useGame.setState({ profileOpen: false })
  requestLook()
}

export function Wardrobe() {
  const me = useDirectory((s) => s.me)
  const pick = useWardrobe((s) => s.pick) ?? me?.character ?? 'designer'
  const gender = useWardrobe((s) => s.gender)
  const strip = useRef<HTMLDivElement>(null)
  const style = styleOf(pick)
  const both = hasGenders(style)
  const i = Math.max(0, PLAYABLE.findIndex((c) => c.id === style))
  const look = getCharacter(pick)

  const tryOn = (id: string) => useWardrobe.setState({ pick: withGender(id, gender) })
  const step = (dir: number) => tryOn(PLAYABLE[(i + dir + PLAYABLE.length) % PLAYABLE.length].id)
  const setGender = (g: Gender) => useWardrobe.setState({ gender: g, pick: withGender(pick, g) })

  const save = async () => {
    const was = useDirectory.getState().me
    backToStreet()
    if (!was || pick === was.character) return
    // you change at once; if the save fails you change back
    useDirectory.setState({ me: { ...was, character: pick } })
    const r = await saveLook(pick)
    const g = useGame.getState()
    if (!r.ok) {
      const now = useDirectory.getState().me
      if (now) useDirectory.setState({ me: { ...now, character: was.character } })
      return g.showToast(`COULDN’T SAVE YOUR LOOK — ${(r.error ?? 'TRY AGAIN').toUpperCase()}`, 'bad')
    }
    g.showToast(`NEW LOOK · ${getCharacter(pick).name}`, 'good')
  }

  // keep the look you're on in view in the row
  useEffect(() => {
    strip.current?.querySelector<HTMLElement>('.chip--on')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [style])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e)) return
      const dir = e.code === 'ArrowLeft' || e.code === 'KeyA' ? -1 : e.code === 'ArrowRight' || e.code === 'KeyD' ? 1 : 0
      if (dir) {
        e.preventDefault()
        e.stopPropagation()
        return step(dir)
      }
      if (e.code === 'KeyM' || e.code === 'KeyF') {
        e.preventDefault()
        e.stopPropagation()
        if (both) setGender(e.code === 'KeyM' ? 'm' : 'f')
        return
      }
      if (e.code === 'Enter' && !e.repeat && !(e.target as HTMLElement).closest('button')) {
        e.preventDefault()
        e.stopPropagation()
        return void save()
      }
      // no other shortcuts while you're dressing (Esc is the profile panel's: it cancels)
      if (e.code !== 'Escape' && e.code !== 'Tab') e.stopPropagation()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  return (
    <div className="wd" role="dialog" aria-label="Change your look" style={{ ['--accent' as string]: look.accent }}>
      <div className="wd-head">
        <h2 className="wd-name">{look.name}</h2>
        <span className="wd-count">
          {i + 1} / {PLAYABLE.length}
        </span>
        {both ? (
          <div className="wd-gender" role="group" aria-label="Body">
            {(['m', 'f'] as const).map((g) => (
              <button key={g} className={`chip slant${gender === g ? ' chip--on' : ''}`} aria-pressed={gender === g} onClick={() => setGender(g)}>
                <span className="unslant chip-name">{g === 'm' ? 'MALE' : 'FEMALE'}</span>
              </button>
            ))}
          </div>
        ) : (
          <span className="wd-note">Same for everyone</span>
        )}
      </div>
      <div className="wd-row">
        <button className="wd-arrow" onClick={() => step(-1)} aria-label="Previous look">
          ◀
        </button>
        <div className="wd-strip" ref={strip}>
          {PLAYABLE.map((c) => (
            <button key={c.id} className={`chip slant${c.id === style ? ' chip--on' : ''}`} onClick={() => tryOn(c.id)} aria-label={c.name} aria-pressed={c.id === style}>
              <span className="chip-swatch" style={{ background: c.accent }} />
              <span className="unslant chip-name">{c.name.replace('THE ', '')}</span>
            </button>
          ))}
        </div>
        <button className="wd-arrow" onClick={() => step(1)} aria-label="Next look">
          ▶
        </button>
      </div>
      <div className="wd-foot">
        <button className="wd-cancel slant" onClick={closeWardrobe}>
          <span className="unslant">CANCEL{!isTouch && <span className="keycap">ESC</span>}</span>
        </button>
        <button className="btn-primary slant wd-save" onClick={() => void save()}>
          <span className="unslant">SAVE LOOK{!isTouch && <span className="keycap">↵</span>}</span>
        </button>
      </div>
    </div>
  )
}
