import type { Status } from '../status'
import { COCONUT_CART, LOTS } from '../layout'
import { lotPoint, lotRot, type Lot } from '../districts/palace/lots'
import { kerb } from '../districts/palace/streets'
// SAMPLE PROFILES — fictional people and companies, for prototyping only.
// Replace with real, consented profiles (or connect Supabase) before sharing publicly.
// Spots are in the Palace Quarter's coordinates (layout.ts) or Gokulam's (districts/gokulam/layout.ts). Palace Quarter
// spots were first set around its old crossroads; `on` moves each with its scene onto the real street.

export type Profile = {
  id: string
  name: string
  role: string
  company: string
  /** Where in Mysuru they say they're from (not where they stand in the scene). */
  location: string
  building?: string
  previously?: string
  /** Where they studied (Mysuru has a lot of colleges, and people ask). */
  college?: string
  /** Work they've shared (hosted build): links out, newest first. */
  work?: { id: string; title: string; link: string; kind: string; line: string; t: number }[]
  openToWork: boolean
  skills: string[]
  links: { portfolio?: string; linkedin?: string; x?: string }
  /** Character style from the roster. */
  character: string
  /** Where they spend time in the district. Either a fixed spot or a looping walk. */
  spot?: { x: number; z: number; face: number }
  path?: [number, number][]
  pause?: number
  /** Fictional sample person (not a real profile). */
  sample?: boolean
  /** Their status above the nameplate (Phase 5F): a short line + emoji. */
  status?: Status
  /** When they became a resident (ms), for their passport page. */
  since?: number
}

const PI = Math.PI

/** An old-frame spot, moved with its scene (the café, the park…) onto the real street. */
function on(l: Lot, x: number, z: number, face: number) {
  const [nx, nz] = lotPoint(l, x, z)
  return { x: nx, z: nz, face: lotRot(l, face) }
}
const COCONUT: Lot = { from: { x: 6.6, z: 18.2, rot: 0 }, to: COCONUT_CART }
/** A stroll along Albert Victor Road's south footpath, from the bus stand to Curzon Park. */
const AVR_WALK: [number, number][] = [0.3, 0.5].map((t) => {
  const k = kerb('avr-w', 0, t, 'R')
  return [k.x + k.nx * 1.3, k.z + k.nz * 1.3]
})

export const PEOPLE: Profile[] = [
  {
    id: 'ananya',
    college: "CAVA",
    status: { emoji: '☕', text: 'Up for a coffee chat about design systems', expiresAt: null },
    name: 'ANANYA RAO',
    role: 'Product Designer',
    company: 'Kettle',
    location: 'Palace Quarter',
    building: 'Doodle Desk',
    previously: 'Hopscotch',
    skills: ['Figma', 'Prototyping', 'Fintech'],
    openToWork: false,
    links: {},
    character: 'designer',
    spot: on(LOTS.cafe, 11, -5.85, PI),
  },
  {
    id: 'priya',
    college: "NIE",
    status: { emoji: '👀', text: 'Looking for a frontend co-founder', expiresAt: null },
    name: 'PRIYA NAIR',
    role: 'Founder',
    company: 'Ganjifa Studio',
    location: 'Vijayanagar',
    building: 'Ganjifa — a design system for Indic apps',
    skills: ['Design systems', 'Indic typography', 'Hiring'],
    openToWork: false,
    links: {},
    character: 'founder',
    spot: on(LOTS.cafe, 14.0, -5.95, PI - 0.5),
  },
  {
    id: 'nikhil',
    college: "SJCE",
    name: 'NIKHIL JOSHI',
    role: 'Partner',
    company: 'Banyan Ventures',
    location: 'Hebbal',
    skills: ['Seed investing', 'Consumer', 'SaaS'],
    openToWork: false,
    links: {},
    character: 'investor',
    spot: on(LOTS.cafe, 15.15, -6.95, -0.97),
  },
  {
    id: 'arjun',
    college: "Maharaja's College",
    name: 'ARJUN MENON',
    role: 'Design Engineer',
    company: 'Loop Labs',
    location: 'Gokulam',
    building: 'Tokenizer — Figma tokens to code',
    skills: ['React', 'Design tokens', 'Figma plugins'],
    openToWork: true,
    links: {},
    character: 'developer',
    spot: { x: -19, z: 9.8, face: PI },
  },
  {
    id: 'karthik',
    college: "VVCE",
    status: { emoji: '🎧', text: 'Heads down till 6 — ping me after', expiresAt: null },
    name: 'KARTHIK SHETTY',
    role: 'Motion Designer',
    company: 'Freelance',
    location: 'Palace Quarter',
    building: 'Kinetic type experiments',
    skills: ['Motion', 'After Effects', 'Type'],
    openToWork: true,
    links: {},
    character: 'rockstar',
    // the walking loop in Curzon Park
    path: ([
      [13, 13],
      [27, 13],
      [27, 27],
      [13, 27],
    ] as [number, number][]).map(([x, z]) => lotPoint(LOTS.park, x, z)),
    pause: 0.8,
  },
  {
    id: 'meera',
    college: "Maharani's College",
    status: { emoji: '💼', text: 'Hiring two product designers this month!', expiresAt: null },
    name: 'MEERA IYER',
    role: 'Brand Designer',
    company: 'Chandana Labs',
    location: 'Palace Quarter',
    building: 'Chandana Labs rebrand',
    previously: 'Studio Kaapi',
    skills: ['Branding', 'Illustration', 'Identity'],
    openToWork: false,
    links: {},
    character: 'creative',
    spot: on(LOTS.labs, -16.2, 7.15, PI),
  },
  {
    id: 'rohan',
    college: "NIE",
    status: { emoji: '🧪', text: 'Shipping v2 this week — need beta testers', expiresAt: null },
    name: 'ROHAN GOWDA',
    role: 'Indie Hacker',
    company: 'Solo',
    location: 'Gokulam',
    building: 'BusBuddy — live city bus ETAs',
    skills: ['Mobile', 'Maps', 'Shipping fast'],
    openToWork: false,
    links: {},
    character: 'maker',
    spot: { x: -36, z: 9.4, face: 0 },
  },
  {
    id: 'vikram',
    college: "SJCE",
    name: 'VIKRAM REDDY',
    role: 'Head of Product',
    company: 'Juno Pay',
    location: 'Kuvempunagar',
    previously: 'Two startups, one exit',
    skills: ['Product strategy', 'Payments', 'Growth'],
    openToWork: false,
    links: {},
    character: 'pm',
    path: AVR_WALK,
    pause: 3,
  },
  {
    id: 'aishwarya',
    college: "Mysore Medical College",
    name: 'AISHWARYA DAS',
    role: 'Design Systems Lead',
    company: 'Sutra',
    location: 'Gokulam',
    building: 'Open-source icon set',
    skills: ['Design systems', 'Icons', 'Accessibility'],
    openToWork: true,
    links: {},
    character: 'hero',
    spot: { x: 20, z: 10.6, face: 0 },
  },
  {
    id: 'farah',
    college: "CAVA",
    status: { emoji: '', text: 'New in Mysuru, say hi!', expiresAt: null },
    name: 'FARAH KHAN',
    role: 'Interaction Designer',
    company: 'Orbit Forge',
    location: 'Palace Quarter',
    building: 'Mission-control UI',
    skills: ['Interaction', 'Data viz', 'Spacetech'],
    openToWork: false,
    links: {},
    character: 'moonshot',
    spot: on(COCONUT, 6.6, 16.6, 0),
  },
  {
    id: 'sam',
    college: "University of Mysore",
    name: "SAM D'SOUZA",
    role: 'Creative Technologist',
    company: 'Byte Mela',
    location: 'Palace Quarter',
    building: 'Robots that sketch',
    skills: ['Creative coding', 'Robotics', '3D'],
    openToWork: true,
    links: {},
    character: 'bot',
    spot: on(LOTS.park, 17.5, 23, -0.6),
  },
]
