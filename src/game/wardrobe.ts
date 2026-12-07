import { create } from 'zustand'
import type { Gender } from './characters/roster'

// THE WARDROBE — change your look in the street, on yourself. It opens from your profile (and the C key on
// desktop, see hud/Wardrobe), turns you round to face the camera, and every look you try is on you at once.
// While it's open the profile panel counts as open (profileOpen stays true), so walking, the pointer lock and
// the other panels all stay out of the way without each needing to know about it.

type Wardrobe = {
  open: boolean
  /** the look being tried on (null: what you're wearing) */
  pick: string | null
  gender: Gender
}

export const useWardrobe = create<Wardrobe>(() => ({ open: false, pick: null, gender: 'f' }))

export const closeWardrobe = () => useWardrobe.setState({ open: false, pick: null })
