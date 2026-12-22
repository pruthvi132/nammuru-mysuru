import type { DistrictId } from './districts/registry'
import { kerb } from './districts/palace/streets'

// MYSURU'S CO-WORKING SPACES, each on a street in the nearest district the city has built so far (Vijayanagar,
// Saraswathipuram and Hebbal aren't built yet, so their spaces stand in next door; every card says where the space
// really is).
// Logos are the spaces' own, taken from their websites (public/coworking). A space without a website gets a
// painted name board instead.

export type CoworkLogo = {
  src: string
  /** width ÷ height of the image */
  aspect: number
  /** the board behind it */
  plate: string
  /** an icon without a wordmark: the name is lettered beside it, in this colour */
  ink?: string
}

export type Cowork = {
  id: string
  name: string
  district: DistrictId
  /** where it really is, as people in Mysuru say it */
  area: string
  /** local +Z is the front; rot turns it like the other buildings */
  x: number
  z: number
  rot: number
  w: number
  d: number
  floors: number
  wall: string
  /** floor bands, the name fascia */
  accent: string
  /** how far in front of the door the walk guide stands you (the lanes are narrow) */
  back: number
  logo?: CoworkLogo
  /** the painted board, for a space with no logo to show */
  board?: { bg: string; fg: string }
  /** a smaller line under the name on the fascia */
  sub: string
  story: string
  map: string
  site?: string
}

const S = Math.PI // facing −Z
const N = 0 // facing +Z
const E = Math.PI / 2 // facing +X

export const COWORKS: Cowork[] = [
  // --- Manasagangotri: the side street past SJCE, for Saraswathipuram, Kuvempunagar, TK Layout and RR Nagar ------
  {
    id: 'wekreate',
    back: 3.4,
    name: 'WeKreate Space',
    district: 'manasagangotri',
    area: 'SARASWATHIPURAM',
    x: 17.6, z: 31, rot: S, w: 8, d: 9, floors: 4,
    wall: '#ECE7DC', accent: '#F5C842',
    logo: { src: '/coworking/wekreate.png', aspect: 2.645, plate: '#FFFFFF' },
    sub: 'NAVARANG · MID WAY · VISHWAMANAVA DOUBLE ROAD',
    story:
      'Five hubs and about 1,000 seats across Saraswathipuram, Vijayanagar and Kuvempunagar: desks, glass cabins and team floors of 30 to 100 seats. This one stands in for its two hubs on Vishwamanava Double Road.',
    map: 'WeKreate Space, Vishwamanava Double Road, Saraswathipuram, Mysuru',
    site: 'https://www.wekreatespace.com/',
  },
  {
    id: 'coworkz',
    back: 3.4,
    name: 'Coworkz Workspace',
    district: 'manasagangotri',
    area: 'SARASWATHIPURAM',
    x: 25.1, z: 30.5, rot: S, w: 6, d: 8, floors: 3,
    wall: '#DDE6E0', accent: '#2F6B5A',
    board: { bg: '#2F6B5A', fg: '#FFF6E5' },
    sub: '5TH MAIN ROAD · KUVEMPUNAGARA NORTH',
    story:
      'A small co-working space on 5th Main Road in Kuvempunagara North, Saraswathipuram, with dedicated desks, open Monday to Saturday. The building here is a stand-in.',
    map: 'Coworkz Workspace, 17 5th Main Road, Kuvempunagara North, Saraswathipuram, Mysuru',
  },
  {
    id: 'ss-spaces',
    back: 3.4,
    name: 'SS Spaces',
    district: 'manasagangotri',
    area: 'TK LAYOUT',
    x: 31.6, z: 30.5, rot: S, w: 6, d: 8, floors: 3,
    wall: '#EFE3CF', accent: '#7A3E2A',
    board: { bg: '#7A3E2A', fg: '#FFF6E5' },
    sub: 'MARUTHI COMPLEX · MARUTHI TEMPLE CIRCLE',
    story:
      'Co-working at Maruthi Complex by the Maruthi temple circle in TK Layout: desks, meeting rooms and day passes. The building here is a stand-in.',
    map: 'SS Spaces, Maruthi Complex, Maruthi Temple Circle, TK Layout, Mysuru',
  },
  {
    id: 'login-workspace',
    back: 3.4,
    name: 'Login Workspace',
    district: 'manasagangotri',
    area: 'TK LAYOUT',
    x: 38.1, z: 30.5, rot: S, w: 6, d: 8, floors: 3,
    wall: '#E4E6EC', accent: '#2E4A7A',
    board: { bg: '#2E4A7A', fg: '#FFF6E5' },
    sub: 'STHIRA BUILDING · NEW KANTHARAJ URS ROAD',
    story:
      'Dedicated desks on the second floor of the Sthira Building on New Kantharaj Urs Road, TK Layout 4th Stage. The building here is a stand-in.',
    map: 'Login Workspace, Sthira Building, New Kantharaj Urs Road, TK Layout, Mysuru',
  },
  {
    id: 'smart-cubicles',
    back: 3.4,
    name: 'Smart Cubicles',
    district: 'manasagangotri',
    area: 'RAJARAJESHWARI NAGAR',
    x: 44.6, z: 30.5, rot: S, w: 6, d: 8, floors: 3,
    wall: '#F0E6E2', accent: '#8A3B52',
    board: { bg: '#8A3B52', fg: '#FFF6E5' },
    sub: 'L3S ARCADE · RING ROAD',
    story:
      'Co-working on the first floor of L3S Arcade on the Ring Road in Rajarajeshwari Nagar, in the city’s south-west. Its part of town isn’t built yet, so it stands here for now.',
    map: 'Smart Cubicles, L3S Arcade, Ring Road, Rajarajeshwari Nagar, Mysuru',
  },

  // --- Gokulam: BM Habitat on the avenue, Mikro Grafeio on 4th Cross, Vijayanagar and Hebbal's on the cross street ---
  {
    id: 'myofficespace',
    back: 3.6,
    name: 'MyOfficeSpace',
    district: 'gokulam',
    area: 'JAYALAKSHMIPURAM',
    x: -12.3, z: -16.75, rot: N, w: 6.6, d: 8.5, floors: 4,
    wall: '#E9E6DF', accent: '#4A4A4A',
    logo: { src: '/coworking/myofficespace.png', aspect: 3.5, plate: '#FFFFFF' },
    sub: 'COHABITAT · BM HABITAT MALL, 2ND FLOOR',
    story:
      'A Mysuru company with ten years in office interiors that now runs co-working and managed offices around the city. Its Cohabitat centre is on the second floor of BM Habitat Mall on Gokulam Main Road; there are more in Vijayanagar and Kuvempunagar.',
    map: 'MyOfficeSpace Cohabitat, BM Habitat Mall, Gokulam Main Road, Jayalakshmipuram, Mysuru',
    site: 'https://www.myofficespace.in/',
  },
  {
    id: 'mikrografeio',
    back: 4.6,
    name: 'Mikro Grafeio',
    district: 'gokulam',
    area: 'GOKULAM MAIN ROAD',
    x: -15, z: -45, rot: E, w: 10, d: 9, floors: 3,
    wall: '#EEE7DA', accent: '#D58A36',
    logo: { src: '/coworking/mikrografeio.png', aspect: 2.443, plate: '#FFFFFF' },
    sub: 'BEYOND WORKSPACES · MANAGED OFFICES',
    story:
      'Mikro Grafeio sets up managed offices for teams that want to work from smaller cities. In Mysuru it has offices on Gokulam Main Road, on Jayachamarajendra Road in Vijayanagar and in Hootagalli. The building here is a stand-in.',
    map: 'Mikro Grafeio, Gokulam Main Road, Mysuru',
    site: 'https://mikrografeio.com/',
  },
  {
    id: 'greencoworks',
    back: 3,
    name: 'Green Coworks',
    district: 'gokulam',
    area: 'VIJAYANAGAR',
    x: -24, z: -32, rot: N, w: 7, d: 8, floors: 3,
    wall: '#E6EFEA', accent: '#54CAB2',
    logo: { src: '/coworking/greencoworks.png', aspect: 1.012, plate: '#FFFFFF', ink: '#1F7A68' },
    sub: '80 FEET BASAVAPURA MAIN ROAD · 4TH STAGE',
    story:
      'Desks on the first floor of a building on 80 Feet Basavapura Main Road, Vijayanagar 4th Stage. Vijayanagar isn’t built yet, so it stands here on a cross street off 4th Cross for now.',
    map: 'Green Coworks, Basavapura Main Road, Vijayanagar 4th Stage, Mysuru',
    site: 'https://greencoworks.com/',
  },
  {
    id: 'vsion',
    back: 3,
    name: 'VSion Tech Park',
    district: 'gokulam',
    area: 'VIJAYANAGAR',
    x: -32, z: -32, rot: N, w: 7, d: 8, floors: 3,
    wall: '#E3E7EE', accent: '#13294B',
    logo: { src: '/coworking/vsion.png', aspect: 3.01, plate: '#FFFFFF' },
    sub: 'NEAR KAVERI GRAMEENA BANK · 4TH STAGE',
    story:
      'Co-working in Vijayanagar 4th Stage near the Kaveri Grameena Bank, from a company with spaces in Chennai and Bengaluru too. Vijayanagar isn’t built yet, so it stands here for now.',
    map: 'VSion Tech Park, Vijayanagar 4th Stage, Mysuru',
    site: 'https://vsion.in/',
  },
  {
    id: 'regus',
    back: 3,
    name: 'Regus, Nesara Tech Park',
    district: 'gokulam',
    area: 'HEBBAL',
    x: -41, z: -32.5, rot: N, w: 9, d: 9, floors: 4,
    wall: '#E2E2E0', accent: '#3A3F47',
    board: { bg: '#3A3F47', fg: '#FFF6E5' },
    sub: 'TOWER 2 · 3RD FLOOR · HEBBAL INDUSTRIAL AREA',
    story:
      'Regus’s Mysuru centre is on the third floor of Tower 2 at Nesara Tech Park in the Hebbal Industrial Area: hot desks by the day, dedicated desks and private offices. It stands here until the city reaches Hebbal.',
    map: 'Regus Nesara Tech Park, Hebbal Industrial Area, Mysuru',
    site: 'https://www.regus.com/en-gb/india/mysuru/coworking',
  },

  // --- Palace Quarter: on Ashoka Road, standing in for the Mall of Mysore on MG Road ---------------------------------
  {
    id: 'sproutbox',
    back: 2.2,
    name: 'SproutBox',
    district: 'palace',
    area: 'MALL OF MYSORE',
    // a stand-in on Ashoka Road, across the Town Hall grounds from Dodda Gadiyara
    ...(() => {
      const k = kerb('ash-s', 0, 0.68, 'L')
      const d = 8
      return { x: k.x + k.nx * (2.4 + d / 2), z: k.z + k.nz * (2.4 + d / 2), rot: k.rot, w: 12, d }
    })(),
    floors: 4,
    wall: '#ECE8DE', accent: '#3A8341',
    logo: { src: '/coworking/sproutbox.png', aspect: 6.206, plate: '#FFFFFF' },
    sub: '4TH FLOOR · MALL OF MYSORE · MG ROAD',
    story:
      'SproutBox takes the fourth floor of the Mall of Mysore on MG Road, with windows that look out to Chamundi Hill. Day passes, desks, cabins and meeting rooms, open every day. The building here is a stand-in.',
    map: 'SproutBox Coworking, Mall of Mysore, MG Road, Mysuru',
    site: 'https://sproutbox.in/',
  },
]

export const coworksIn = (d: DistrictId) => COWORKS.filter((c) => c.district === d)

/** The way the front faces, as a unit vector on the ground. */
export const facing = (c: Cowork): [number, number] => [Math.sin(c.rot), Math.cos(c.rot)]

/** A step back from the front door, where the walk guide puts you to read the sign. */
export function standAt(c: Cowork): [number, number] {
  const [fx, fz] = facing(c)
  return [c.x + fx * (c.d / 2 + c.back), c.z + fz * (c.d / 2 + c.back)]
}

/** Where it shows its story card as you walk up: just in front of the door. */
export const coworkLandmarks = (d: DistrictId) =>
  coworksIn(d).map((c) => {
    const [x, z] = standAt(c)
    return { x, z, r: 3.3, label: c.name.toUpperCase() }
  })

/** The ground the building stands on, for colliders: [x0, x1, z0, z1] in the world (rot is 0 or π). */
export function footprint(c: Cowork): [number, number, number, number] {
  const turned = Math.abs(Math.sin(c.rot)) > 0.5
  const hw = (turned ? c.d : c.w) / 2
  const hd = (turned ? c.w : c.d) / 2
  return [c.x - hw, c.x + hw, c.z - hd, c.z + hd]
}
