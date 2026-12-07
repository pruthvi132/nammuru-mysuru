import { C } from '@/lib/palette'
import { modelUrl } from '@/lib/hosting'
import type { Extra } from './extras'

// Playable character styles (CLAUDE.md Phase 2). One shared universe: same
// proportions push, same palette discipline, South Indian skin tones.
//
// Interim assets: CC0 "Ultimate Modular Men/Women" by Quaternius (poly.pizza)
// and CC0 "RobotExpressive" — restyled here. See public/models/CREDITS.md.

export type Rig = 'modular' | 'robot'

export type CharacterDef = {
  id: string
  name: string
  tagline: string
  file: string
  rig: Rig
  /** Signature colour — used for UI swatches. */
  accent: string
  /** Material name → colour. Unlisted materials keep a neutral restyle. */
  colors: Record<string, string>
  hide?: string[]
  /** Materials to hide entirely. */
  invisible?: string[]
  /** Materials rendered as clear glass with a bright rim (the guest look). */
  glass?: string[]
  /** Not offered on the character-select screen. */
  hidden?: boolean
  /** Which body this style's default model has (null = neither, e.g. helmet / robot). */
  gender?: Gender | null
  /** The other body for this style. */
  alt?: Variant
  /** Worn on top of the model: a peta, glasses, a backpack… (see extras.ts) */
  extras?: Extra[]
}

export type Gender = 'm' | 'f'
type Variant = { file: string; colors: Record<string, string>; hide?: string[]; extras?: Extra[] }

const SKIN = { a: '#8D5A3B', b: '#A86F4C', c: '#7A4A30', d: '#B57E5A', e: '#C68E68' }
const HAIR = '#1F1A18'
const INK = '#2B2F45'
const CREAM = '#F3EDE1'

export const CLIPS: Record<Rig, { idle: string; walk: string; run: string; wave: string }> = {
  modular: { idle: 'CharacterArmature|Idle', walk: 'CharacterArmature|Walk', run: 'CharacterArmature|Run', wave: 'CharacterArmature|Wave' },
  robot: { idle: 'Idle', walk: 'Walking', run: 'Running', wave: 'Wave' },
}

export const ROSTER: CharacterDef[] = [
  {
    id: 'designer',
    name: 'THE DESIGNER',
    tagline: 'Pixels with attitude.',
    file: modelUrl('/models/characters/designer.glb'),
    rig: 'modular',
    gender: 'f',
    alt: {
      file: modelUrl('/models/characters/rockstar.glb'),
      colors: { Skin: SKIN.d, Black: INK, LightBlue: '#23262F', White: CREAM, Red_Dark: C.FLAME, Red: C.FLAME, Earrings: C.KERB_YELLOW, Eyebrows: HAIR, Eye: '#22171F' },
    },
    accent: C.FLAME,
    colors: { Skin: SKIN.b, Pink: C.FLAME, Black: INK, Grey: '#6B7083', Hair_Brown: HAIR, Brown: '#4A3A30' },
  },
  {
    id: 'developer',
    name: 'THE DEVELOPER',
    tagline: 'Ships at 2 AM.',
    file: modelUrl('/models/characters/developer.glb'),
    rig: 'modular',
    gender: 'm',
    alt: {
      file: modelUrl('/models/characters/creative.glb'),
      colors: { Skin: SKIN.b, White: '#1F8A70', Orange: INK, Grey: INK, Hair_Blond: HAIR, Hair_Brown: HAIR, Brown: '#3B302A' },
    },
    accent: '#1F8A70',
    colors: { Skin: SKIN.a, Purple: '#1F8A70', White: CREAM, LightBlue: INK, Hair: HAIR, Eyebrows: HAIR, Eye: '#22171F' },
  },
  {
    id: 'founder',
    name: 'THE FOUNDER',
    tagline: 'Pitch deck always loaded.',
    file: modelUrl('/models/characters/founder.glb'),
    rig: 'modular',
    gender: 'f',
    alt: {
      file: modelUrl('/models/characters/investor.glb'),
      colors: { Skin: SKIN.a, Suit: C.BMTC_BLUE, Black: '#2B2D33', White: CREAM, Tie: C.KERB_YELLOW, Hair: HAIR, Eyebrows: HAIR, Eye: '#22171F' },
    },
    accent: C.BMTC_BLUE,
    colors: { Skin: SKIN.d, Black: C.BMTC_BLUE, White: CREAM, Hair_Blond: HAIR, Hair_Brown: HAIR, Brown: '#2B2D33' },
  },
  {
    id: 'maker',
    name: 'THE MAKER',
    tagline: 'Builds in public.',
    file: modelUrl('/models/characters/maker.glb'),
    rig: 'modular',
    gender: 'm',
    alt: {
      file: modelUrl('/models/characters/adventurer_f.glb'),
      colors: {
        Skin: SKIN.e,
        Green: '#D9A441',
        LightGreen: C.WALL_BUTTER,
        White: CREAM,
        Brown2: '#3B302A',
        Gold: C.KERB_YELLOW,
        Brown_02: '#5B4A40',
        Hair_Brown: HAIR,
        Brown: '#4A3A30',
      },
    },
    accent: '#D9A441',
    colors: {
      Skin: SKIN.c,
      Green: '#D9A441',
      LightGreen: C.WALL_BUTTER,
      Brown: '#5B4A40',
      Brown2: '#3B302A',
      Black: INK,
      Grey: '#7D8791',
      Gold: C.KERB_YELLOW,
      Hair: HAIR,
      Eyebrows: HAIR,
      Eye: '#22171F',
    },
  },
  {
    id: 'creative',
    name: 'THE CREATIVE',
    tagline: 'Brand, motion, magic.',
    file: modelUrl('/models/characters/creative.glb'),
    rig: 'modular',
    gender: 'f',
    alt: {
      file: modelUrl('/models/characters/developer.glb'),
      colors: { Skin: SKIN.c, Purple: C.TERRACOTTA, White: CREAM, LightBlue: '#4A4D55', Hair: HAIR, Eyebrows: HAIR, Eye: '#22171F' },
    },
    accent: C.TERRACOTTA,
    colors: { Skin: SKIN.e, White: CREAM, Orange: C.TERRACOTTA, Grey: '#4A4D55', Hair_Blond: HAIR, Hair_Brown: HAIR, Brown: '#3B302A' },
  },
  {
    id: 'pm',
    name: 'THE PRODUCT LEAD',
    tagline: 'Roadmaps & filter coffee.',
    file: modelUrl('/models/characters/pm.glb'),
    rig: 'modular',
    gender: 'm',
    alt: {
      file: modelUrl('/models/characters/formal_f.glb'),
      colors: { Skin: SKIN.d, Red: HAIR, LimeGreen: C.WALL_BUTTER, Brown: '#3E5C8A', Gold: C.KERB_YELLOW },
    },
    accent: '#3E5C8A',
    colors: {
      Skin: SKIN.a,
      Skin_Darker: '#6E4430',
      White: CREAM,
      LightBlue: '#3E5C8A',
      Red_Dark: C.FLAME,
      LightBrown: C.WALL_BUTTER,
      Hair: HAIR,
      Eyebrows: HAIR,
      Eye: '#22171F',
    },
  },
  {
    id: 'rockstar',
    name: 'THE MOTION ARTIST',
    tagline: 'Loud colours, louder ideas.',
    file: modelUrl('/models/characters/rockstar.glb'),
    rig: 'modular',
    gender: 'm',
    alt: {
      file: modelUrl('/models/characters/designer.glb'),
      colors: { Skin: SKIN.e, Pink: C.WALL_PINK, Black: '#23262F', Grey: '#4A6FA8', Hair_Brown: HAIR, Brown: '#3B302A' },
    },
    accent: C.WALL_PINK,
    colors: {
      Skin: SKIN.b,
      Black: '#23262F',
      LightBlue: '#4A6FA8',
      White: CREAM,
      Red_Dark: C.WALL_PINK,
      Red: C.WALL_PINK,
      Earrings: C.KERB_YELLOW,
      Eyebrows: HAIR,
      Eye: '#22171F',
    },
  },
  {
    id: 'investor',
    name: 'THE INVESTOR',
    tagline: 'Looking for the next unicorn.',
    file: modelUrl('/models/characters/investor.glb'),
    rig: 'modular',
    gender: 'm',
    alt: {
      file: modelUrl('/models/characters/founder.glb'),
      colors: { Skin: SKIN.b, Black: '#3A3F55', White: CREAM, Hair_Blond: HAIR, Hair_Brown: HAIR, Brown: '#23262F' },
    },
    accent: '#3A3F55',
    colors: { Skin: SKIN.d, Suit: '#3A3F55', Black: '#23262F', White: CREAM, Tie: C.FLAME, Hair: HAIR, Eyebrows: HAIR, Eye: '#22171F' },
  },
  {
    id: 'hero',
    name: 'THE HERO',
    tagline: 'Saves the sprint.',
    file: modelUrl('/models/characters/hero.glb'),
    rig: 'modular',
    gender: 'f',
    alt: {
      file: modelUrl('/models/characters/swat_m.glb'),
      colors: { Skin: SKIN.a, Swat: '#FFB020', Swat_Black: '#23262F', Visor: '#1C2433' },
    },
    accent: '#FFB020',
    colors: {
      Skin: SKIN.c,
      Blue: '#FFB020',
      LightBlue: '#FFD27A',
      Black: '#23262F',
      Grey: '#ECE6DA',
      Metal: '#C3C9CF',
      DarkBrown: '#3B302A',
      Brown: '#4A3A30',
      Hair_Black: HAIR,
    },
    hide: ['Pistol'],
  },
  {
    id: 'moonshot',
    name: 'THE MOONSHOT',
    tagline: 'Building for orbit.',
    file: modelUrl('/models/characters/moonshot.glb'),
    rig: 'modular',
    accent: C.WALL_POWDER,
    colors: { SciFi_Light: CREAM, SciFi_Light_Accent: '#FFB020', SciFi_Main: C.WALL_POWDER, SciFi_MainDark: INK, Grey: '#9AA0A8' },
  },
  {
    id: 'bot',
    name: 'THE BOT',
    tagline: 'Beep. Ship it.',
    file: modelUrl('/models/robot.glb'),
    rig: 'robot',
    accent: '#F25C2A',
    colors: { Main: '#F25C2A', Grey: '#ECE6DA', Black: '#262A35' },
  },
]

// --- the Mysuru set: same bodies, local clothes, and things people here actually wear -------------
const SILK_MAROON = '#7A1F2B'
const SILK_GOLD = '#D9A93A'
ROSTER.push(
  {
    id: 'dasara',
    name: 'THE DASARA LOOK',
    tagline: 'Peta, silk, a gold border.',
    file: modelUrl('/models/characters/investor.glb'),
    rig: 'modular',
    gender: 'm',
    accent: SILK_MAROON,
    colors: { Skin: SKIN.a, Suit: '#F4ECDA', Black: '#F4ECDA', White: '#F4ECDA', Tie: SILK_GOLD, Hair: HAIR, Eyebrows: HAIR, Eye: '#22171F' },
    extras: [{ kind: 'peta', c: SILK_MAROON, c2: SILK_GOLD }],
    alt: {
      file: modelUrl('/models/characters/formal_f.glb'),
      colors: { Skin: SKIN.d, Red: HAIR, LimeGreen: SILK_MAROON, Brown: SILK_GOLD, Gold: SILK_GOLD },
      extras: [{ kind: 'mallige' }],
    },
  },
  {
    id: 'filmmaker',
    name: 'THE FILMMAKER',
    tagline: 'Rolling at golden hour.',
    file: modelUrl('/models/characters/developer.glb'),
    rig: 'modular',
    gender: 'm',
    accent: '#C4252F',
    colors: { Skin: SKIN.b, Purple: '#23262F', White: '#3A3F35', LightBlue: '#4A4D55', Hair: HAIR, Eyebrows: HAIR, Eye: '#22171F' },
    extras: [{ kind: 'capBack', c: '#C4252F' }, { kind: 'camera' }],
    alt: {
      file: modelUrl('/models/characters/creative.glb'),
      colors: { Skin: SKIN.c, White: '#23262F', Orange: '#3A3F35', Grey: '#4A4D55', Hair_Blond: HAIR, Hair_Brown: HAIR, Brown: '#2B2D33' },
    },
  },
  {
    id: 'student',
    name: 'THE STUDENT',
    tagline: 'Lab record due Monday.',
    file: modelUrl('/models/characters/pm.glb'),
    rig: 'modular',
    gender: 'm',
    accent: '#1F4E8C',
    colors: { Skin: SKIN.e, Skin_Darker: '#8A5A3E', White: '#F3EDE1', LightBlue: '#1F4E8C', Red_Dark: '#F2A51A', LightBrown: '#3E5C8A', Hair: HAIR, Eyebrows: HAIR, Eye: '#22171F' },
    extras: [{ kind: 'backpack', c: '#C4252F', c2: '#23262F' }],
    alt: {
      file: modelUrl('/models/characters/creative.glb'),
      colors: { Skin: SKIN.b, White: '#1F4E8C', Orange: '#F3EDE1', Grey: '#3E5C8A', Hair_Blond: HAIR, Hair_Brown: HAIR, Brown: '#3B302A' },
      extras: [{ kind: 'backpack', c: '#F2A51A', c2: '#1F4E8C' }, { kind: 'glasses' }],
    },
  },
  {
    id: 'professor',
    name: 'THE PROFESSOR',
    tagline: 'Office hours by the lake.',
    file: modelUrl('/models/characters/investor.glb'),
    rig: 'modular',
    gender: 'm',
    accent: '#7A5A3A',
    colors: { Skin: SKIN.c, Suit: '#7A5A3A', Black: '#3B302A', White: '#F3EDE1', Tie: '#2F6B4F', Hair: '#3A3A3A', Eyebrows: '#3A3A3A', Eye: '#22171F' },
    extras: [{ kind: 'glasses', c: '#3B302A' }],
    alt: {
      file: modelUrl('/models/characters/founder.glb'),
      colors: { Skin: SKIN.a, Black: '#2F6B4F', White: '#F3EDE1', Hair_Blond: HAIR, Hair_Brown: HAIR, Brown: '#3B302A' },
      extras: [{ kind: 'glasses', c: '#7A1F2B' }, { kind: 'mallige' }],
    },
  },
  {
    id: 'yogi',
    name: 'THE YOGI',
    tagline: 'Gokulam, 6 AM.',
    file: modelUrl('/models/characters/maker.glb'),
    rig: 'modular',
    gender: 'm',
    accent: '#E07A1F',
    hide: ['Backpack'],
    colors: { Skin: SKIN.a, Green: '#F3EDE1', LightGreen: '#F3EDE1', Brown: '#E07A1F', Brown2: '#3B302A', Black: '#F3EDE1', Grey: '#E07A1F', Gold: SILK_GOLD, Hair: HAIR, Eyebrows: HAIR, Eye: '#22171F' },
    extras: [{ kind: 'mat', c: '#7A3E8E' }],
    alt: {
      file: modelUrl('/models/characters/adventurer_f.glb'),
      colors: { Skin: SKIN.d, Green: '#E07A1F', LightGreen: '#F3EDE1', White: '#F3EDE1', Brown2: '#3B302A', Gold: SILK_GOLD, Brown_02: '#E07A1F', Hair_Brown: HAIR, Brown: '#3B302A' },
      extras: [{ kind: 'mat', c: '#2F6B4F' }],
    },
  },
  {
    id: 'artist',
    name: 'THE ARTIST',
    tagline: 'Charcoal on every sleeve.',
    file: modelUrl('/models/characters/pm.glb'),
    rig: 'modular',
    gender: 'm',
    accent: '#E8B21C',
    colors: { Skin: SKIN.d, Skin_Darker: '#7A4A30', White: '#F3EDE1', LightBlue: '#2B2F45', Red_Dark: '#E8B21C', LightBrown: '#5A6B8A', Hair: HAIR, Eyebrows: HAIR, Eye: '#22171F' },
    extras: [{ kind: 'beret', c: '#C4252F' }],
    alt: {
      file: modelUrl('/models/characters/founder.glb'),
      colors: { Skin: SKIN.c, Black: '#E8B21C', White: '#2B2F45', Hair_Blond: HAIR, Hair_Brown: HAIR, Brown: '#3B302A' },
      extras: [{ kind: 'beret', c: '#2B2F45' }],
    },
  },
  {
    id: 'cyclist',
    name: 'THE CYCLIST',
    tagline: 'Trin Trin to campus.',
    file: modelUrl('/models/characters/developer.glb'),
    rig: 'modular',
    gender: 'm',
    accent: '#2E9E6B',
    colors: { Skin: SKIN.e, Purple: '#2E9E6B', White: '#F3EDE1', LightBlue: '#23262F', Hair: HAIR, Eyebrows: HAIR, Eye: '#22171F' },
    extras: [{ kind: 'helmet', c: '#F2A51A', c2: '#23262F' }],
    alt: {
      file: modelUrl('/models/characters/creative.glb'),
      colors: { Skin: SKIN.b, White: '#F3EDE1', Orange: '#2E9E6B', Grey: '#23262F', Hair_Blond: HAIR, Hair_Brown: HAIR, Brown: '#3B302A' },
      extras: [{ kind: 'helmet', c: '#2E9E6B', c2: '#F3EDE1' }],
    },
  },
)

// Guests explore as the Invisible: a glass body in a hoodie, shorts and sneakers.
ROSTER.push({
  id: 'invisible',
  name: 'THE INVISIBLE',
  tagline: 'Nobody can see you yet.',
  file: modelUrl('/models/characters/developer.glb'),
  rig: 'modular',
  accent: '#9AA0A8',
  colors: { Purple: '#ECE6DA', White: '#ECE6DA', LightBlue: '#7D8791' },
  glass: ['Skin', 'Hair'],
  invisible: ['Eye', 'Eyebrows'],
  hidden: true,
})

export const PLAYABLE = ROSTER.filter((c) => !c.hidden)

export const DEFAULT_CHARACTER = 'designer'

// A character id is the style, optionally with a body: "designer", "designer:m", "designer:f".
// A bare style means its default model (so existing saved ids keep working).
export const styleOf = (id: string) => id.split(':')[0]
export const hasGenders = (style: string) => !!ROSTER.find((c) => c.id === style)?.alt

export function genderOf(id: string): Gender | null {
  const [style, g] = id.split(':')
  const def = ROSTER.find((c) => c.id === style)
  if (!def?.alt) return def?.gender ?? null
  return g === 'm' || g === 'f' ? g : (def.gender ?? null)
}

export function withGender(id: string, g: Gender) {
  const style = styleOf(id)
  return hasGenders(style) ? `${style}:${g}` : style
}

const resolved = new Map<string, CharacterDef>()
export function getCharacter(id: string): CharacterDef {
  let d = resolved.get(id)
  if (d) return d
  const base = ROSTER.find((c) => c.id === styleOf(id)) ?? ROSTER[0]
  const g = genderOf(id)
  d = base.alt && g && g !== base.gender ? { ...base, ...base.alt, id, gender: g } : { ...base, id }
  resolved.set(id, d)
  return d
}

/** Every model file a character could use (for preloading). */
export const ALL_FILES = [...new Set(ROSTER.flatMap((c) => [c.file, ...(c.alt ? [c.alt.file] : [])]))]
