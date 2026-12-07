import type { Status } from '../status'
// SAMPLE PROFILES — fictional people and companies, for prototyping only.
// Replace with real, consented profiles (or connect Supabase) before sharing publicly.
// Spots are in the Palace Quarter's coordinates (layout.ts) or Gokulam's (districts/gokulam/layout.ts).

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
    spot: { x: 11, z: -5.85, face: PI },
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
    spot: { x: 14.0, z: -5.95, face: PI - 0.5 },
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
    spot: { x: 15.15, z: -6.95, face: -0.97 },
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
    path: [
      [13, 13],
      [27, 13],
      [27, 27],
      [13, 27],
    ],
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
    spot: { x: -16.2, z: 7.15, face: PI },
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
    path: [
      [-6.4, -11],
      [-6.4, -25],
    ],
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
    spot: { x: 6.6, z: 16.6, face: 0 },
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
    spot: { x: 17.5, z: 23, face: -0.6 },
  },
]
