import type { DistrictId } from '../districts/registry'
import { FOOT_Z, GOPURAM, MAHISHASURA, NANDI, STAIR, TOP_Z, VIEW } from '../districts/chamundi/layout'
import { CART, CHIKKA, SODA, GATE, GURU, MARKET_FRONT, MK_PORTAL, RAHEES, ROAMBAY, SHOP_FRONT, STALLS, XPLOREST, eatery } from '../districts/market/layout'
import { PALACE_PORTAL } from '../districts/palace'
import { BUS_STOP, COLLEGES, ELEPHANT, LOTS, MARKET_STALL, TONGA, TOWN_HALL, TRIN_TRIN } from '../layout'
import { lotPoint } from '../districts/palace/lots'
import { DG_ISLAND, GATE_WALK, kerb, PALACE_AT } from '../districts/palace/streets'
import { BEEDU, BORRBO, GOKULAM_PORTAL, KALIDASA_POST, ROAMBAY_GK, TRIPPR, ZOSTEL, gateAt, gateLine } from '../districts/gokulam/layout'
import { GATE_Z, GREEN, LEO, MG_PORTAL } from '../districts/manasagangotri/layout'
import { CH_PORTAL } from '../districts/chamundi/layout'
import { COWORKS, standAt } from '../coworking'

/** A spot `d` in front of something placed facing its street. */
const front = (p: { x: number; z: number; rot: number }, d: number): [number, number] => [p.x + Math.sin(p.rot) * d, p.z + Math.cos(p.rot) * d]
const college = (id: string) => COLLEGES.find((c) => c.id === id)!
const collegeAt = (id: string): [number, number] => [college(id).x, college(id).z]
const collegeStand = (id: string) => front(college(id), college(id).d / 2 + 4.5)

// THE WALK GUIDE (Nammuru): places worth stopping at, one true line each, and where to stand to see them.
// Stories are checked facts about the real places; the few cafés and studios drawn for the game say they're made up.
// stand = where you land; look = what you face. Landmark labels match the districts' landmark lists, so the
// same line shows as a story card when you walk up to it.

export type Place = {
  id: string
  district: DistrictId
  /** the landmark label it matches (upper case, as the HUD shows it) */
  label: string
  /** what to call it on cards */
  name: string
  kn?: string
  kind: 'heritage' | 'college' | 'food' | 'nature' | 'street' | 'stay' | 'work'
  story: string
  stand: [number, number]
  look: [number, number]
  pitch?: number
  /** the real place, as you'd type it into Google Maps (made-up places have none) */
  map?: string
  /** a Wikipedia title to read more */
  wiki?: string
  /** the place's own website */
  site?: string
  /** anything to book there (the temple's own e-services, say) */
  book?: { label: string; url: string }
  /** tells its story on the street but isn't listed in the guide (the portals) */
  quiet?: boolean
}

export type PlaceLink = { kind: 'map' | 'site' | 'more' | 'book'; label: string; url: string }

/** What a card can open: the real place on a map, its own website, more to read, anything to book. */
export function placeLinks(p: Place): PlaceLink[] {
  const out: PlaceLink[] = []
  if (p.map) out.push({ kind: 'map', label: 'OPEN IN MAPS', url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.map)}` })
  if (p.site) out.push({ kind: 'site', label: 'VISIT THEIR SITE', url: p.site })
  if (p.wiki) out.push({ kind: 'more', label: 'READ MORE', url: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(p.wiki)}&go=Go` })
  if (p.book) out.push({ kind: 'book', label: p.book.label, url: p.book.url })
  return out
}

export const PLACES: Place[] = [
  // --- Palace Quarter ------------------------------------------------------------------------------
  {
    id: 'palace',
    name: 'Amba Vilas Palace',
    district: 'palace',
    label: 'NORTH GATE',
    kn: 'ಅಂಬಾ ವಿಲಾಸ ಅರಮನೆ',
    kind: 'heritage',
    story: 'Amba Vilas Palace switches on nearly 100,000 bulbs on Sundays and public holidays, 7 to 8 PM. Stand across Albert Victor Road from the north gate and look through.',
    stand: [30.2, 3.4],
    look: [PALACE_AT.x, PALACE_AT.z],
    pitch: -0.1,
  },
  {
    id: 'clock',
    name: 'Dodda Gadiyara',
    district: 'palace',
    label: 'DODDA GADIYARA',
    kn: 'ದೊಡ್ಡ ಗಡಿಯಾರ',
    kind: 'heritage',
    story: 'The big clock tower: 75 feet tall, built in 1927, with Kannada numerals on its face. It stands on its own island where Ashoka Road forks. Look up at the dial.',
    stand: [DG_ISLAND.x - 9.5, DG_ISLAND.z + 4],
    look: [DG_ISLAND.x, DG_ISLAND.z],
    pitch: -0.4,
  },
  {
    id: 'elephant',
    name: 'Jamboo Savari',
    district: 'palace',
    label: 'JAMBOO SAVARI',
    kn: 'ಜಂಬೂ ಸವಾರಿ',
    kind: 'heritage',
    story: 'At Dasara an elephant carries the 750 kg golden howdah from the palace to Bannimantap. This one waits in full dress inside the north gate.',
    stand: [GATE_WALK.x - 1.2, 39.5],
    look: [ELEPHANT.x, ELEPHANT.z],
    pitch: 0.06,
  },
  {
    id: 'trintrin',
    name: 'Trin Trin',
    district: 'palace',
    label: 'TRIN TRIN',
    kn: 'ಟ್ರಿನ್ ಟ್ರಿನ್',
    kind: 'street',
    story: 'India’s first public bicycle share, launched here in 2017. The yellow bikes are named after the sound of their bells; this dock is by the City Bus Stand.',
    stand: front(TRIN_TRIN, 3.4),
    look: [TRIN_TRIN.x, TRIN_TRIN.z],
    pitch: 0.2,
  },
  {
    id: 'tonga',
    name: 'The tonga stand',
    district: 'palace',
    label: 'TONGA STAND',
    kn: 'ಟಾಂಗಾ',
    kind: 'street',
    story: 'Horse-drawn tongas still wait for riders on the roads around the palace.',
    stand: (() => {
      const k = kerb('avr-w', 0, 0.9, 'R')
      return [k.x + k.nx * 1.2, k.z + k.nz * 1.2] as [number, number]
    })(),
    look: [TONGA.x, TONGA.z],
  },
  {
    id: 'mysorepak',
    name: 'Mysore Pak Stores',
    district: 'palace',
    label: 'MYSORE PAK STORES',
    kn: 'ಮೈಸೂರು ಪಾಕ್',
    kind: 'food',
    story: 'Mysore Pak and sandalwood on Albert Victor Road, silk round the corner on Sayyaji Rao Road. The pak, the story goes, was first made in the palace kitchens. The shops are made up.',
    stand: lotPoint(LOTS.shops[3], 42, -3.2),
    look: lotPoint(LOTS.shops[3], 42, -12),
    pitch: 0.12,
  },
  {
    id: 'maharajas',
    name: "Maharaja's College",
    district: 'palace',
    label: "MAHARAJA'S COLLEGE",
    kn: 'ಮಹಾರಾಜ ಕಾಲೇಜು',
    kind: 'college',
    story: 'R. K. Narayan studied here and Radhakrishnan taught philosophy here from 1918 to 1921. Kuvempu taught here too. The real college is west of here, past K.R. Circle.',
    stand: collegeStand('maharajas'),
    look: collegeAt('maharajas'),
  },
  {
    id: 'mmc',
    name: 'Mysore Medical College',
    district: 'palace',
    label: 'MYSORE MEDICAL COLLEGE',
    kn: 'ಮೈಸೂರು ವೈದ್ಯಕೀಯ ಕಾಲೇಜು',
    kind: 'college',
    story: 'Founded in 1924. The real campus is up Sayyaji Rao Road to the north; this one stands at the top of the quarter.',
    stand: collegeStand('mmc'),
    look: collegeAt('mmc'),
  },
  {
    id: 'maharanis',
    name: "Maharani's College",
    district: 'palace',
    label: "MAHARANI'S COLLEGE",
    kn: 'ಮಹಾರಾಣಿ ಕಾಲೇಜು',
    kind: 'college',
    story: 'Arts, science and commerce. The real college is west of here, along D. Devaraja Urs Road and beyond.',
    stand: collegeStand('maharanis'),
    look: collegeAt('maharanis'),
  },
  {
    id: 'cava',
    name: 'CAVA, Academy of Visual Arts',
    district: 'palace',
    label: 'CAVA · ACADEMY OF VISUAL ARTS',
    kn: 'ಚಾಮರಾಜೇಂದ್ರ ದೃಶ್ಯಕಲಾ ಅಕಾಡೆಮಿ',
    kind: 'college',
    story: 'Began in 1906 as the Chamarajendra Technical Institute. Students’ sculptures stand out front. The real campus is a short walk north of Devaraja Market.',
    stand: collegeStand('cava'),
    look: collegeAt('cava'),
  },

  // --- Gokulam --------------------------------------------------------------------------------------
  {
    id: 'shala',
    name: 'The Shala House',
    district: 'gokulam',
    label: 'THE SHALA HOUSE',
    kind: 'street',
    story: 'Gokulam fills with yoga students from around the world. The shala and the café next door are made up; the mats are real enough.',
    stand: [-16, 5],
    look: [-16, 14],
  },
  {
    id: 'vvce',
    name: 'VVCE',
    district: 'gokulam',
    label: 'VVCE',
    kn: 'ವಿದ್ಯಾವರ್ಧಕ ಎಂಜಿನಿಯರಿಂಗ್ ಕಾಲೇಜು',
    kind: 'college',
    story: 'Vidyavardhaka College of Engineering, in Gokulam 3rd Stage.',
    stand: [6.5, -32],
    look: [15, -32],
  },
  {
    id: 'nie',
    name: 'NIE',
    district: 'gokulam',
    label: 'NIE',
    kn: 'ಎನ್‌ಐಇ',
    kind: 'college',
    story: 'Started in 1946 under a thatched roof in Lakshmipuram, with 86 students in the first batch.',
    stand: [2, 27],
    look: [2, 36],
  },
  {
    id: 'mural',
    name: 'The mural wall',
    district: 'gokulam',
    label: 'THE MURAL WALL',
    kind: 'street',
    story: '"Nidhanave Pradhana" — slow is what matters. A good wall to meet in front of.',
    stand: [27, 4.5],
    look: [27, 12],
  },

  // --- Manasagangotri -------------------------------------------------------------------------------
  {
    id: 'kere',
    name: 'Kukkarahalli Lake',
    district: 'manasagangotri',
    label: 'KUKKARAHALLI LAKE',
    kn: 'ಕುಕ್ಕರಹಳ್ಳಿ ಕೆರೆ',
    kind: 'nature',
    story: 'Built in 1864. A 4.5 km walk on the bund; walkers come 6–9 AM and 4–7 PM, and painted storks nest on the island.',
    stand: [4, -9.4],
    look: [4, -40],
    pitch: 0.08,
  },
  {
    id: 'crawford',
    name: 'Crawford Hall',
    district: 'manasagangotri',
    label: 'CRAWFORD HALL',
    kn: 'ಮೈಸೂರು ವಿಶ್ವವಿದ್ಯಾನಿಲಯ',
    kind: 'college',
    story: 'The University of Mysore opened in 1916. Results still go up on these steps.',
    stand: [0, 19],
    look: [0, 31],
  },
  {
    id: 'sjce',
    name: 'SJCE',
    district: 'manasagangotri',
    label: 'SJCE',
    kn: 'ಎಸ್‌ಜೆಸಿಇ',
    kind: 'college',
    story: 'Now JSS Science and Technology University, on the campus side of the lake.',
    stand: [26, 8],
    look: [26, 15],
  },
  {
    id: 'aiish',
    name: 'AIISH',
    district: 'manasagangotri',
    label: 'AIISH',
    kn: 'ಅಖಿಲ ಭಾರತ ವಾಕ್ ಶ್ರವಣ ಸಂಸ್ಥೆ',
    kind: 'college',
    story: 'All India Institute of Speech and Hearing, at the edge of the campus.',
    stand: [-34, 9],
    look: [-34, 16],
  },
  {
    id: 'canteen',
    name: 'Gangotri Canteen',
    district: 'manasagangotri',
    label: 'GANGOTRI CANTEEN',
    kind: 'food',
    story: 'Chai, filter coffee and masala puri. The canteen is made up; the queue is accurate.',
    stand: [9, 4.5],
    look: [9, 9.5],
  },
  // --- Co-working (coworking.ts holds the buildings) --------------------------------------------------
  ...COWORKS.map((c): Place => {
    const stand = standAt(c)
    return {
      id: `cowork-${c.id}`,
      name: c.name,
      district: c.district,
      label: c.name.toUpperCase(),
      kind: 'work',
      story: c.story,
      stand,
      look: [c.x, c.z],
      pitch: -0.2,
      map: c.map,
      site: c.site,
    }
  }),
]

// --- Chamundi Hill ---------------------------------------------------------------------------------
PLACES.push(
  {
    id: 'steps',
    name: 'The 1,000 steps',
    district: 'chamundi',
    label: 'THE 1,000 STEPS',
    kn: 'ಸಾವಿರ ಮೆಟ್ಟಿಲು',
    kind: 'heritage',
    story: 'Dodda Devaraja Wadiyar had the stone steps laid in 1659. Today it’s just over a thousand of them to the temple at the top.',
    stand: [0, FOOT_Z + 3],
    look: [0, TOP_Z],
    pitch: -0.08,
  },
  {
    id: 'nandi',
    name: 'The Nandi',
    district: 'chamundi',
    label: 'NANDI',
    kn: 'ನಂದಿ',
    kind: 'heritage',
    story: 'Carved from a single granite boulder in 1659: about 16 feet tall and 25 feet long, near the 700th step.',
    stand: [STAIR + 1.4, NANDI.z + 3.2],
    look: [NANDI.x - 1, NANDI.z],
    pitch: -0.05,
  },
  {
    id: 'temple',
    name: 'Chamundeshwari Temple',
    district: 'chamundi',
    label: 'CHAMUNDESHWARI TEMPLE',
    kn: 'ಚಾಮುಂಡೇಶ್ವರಿ ದೇವಸ್ಥಾನ',
    kind: 'heritage',
    story: 'The Wadiyars’ family goddess. Krishnaraja Wadiyar III rebuilt the seven-tier gopuram, about 40 metres tall, in the 1820s.',
    stand: [0, TOP_Z + 5],
    look: [GOPURAM.x, GOPURAM.z],
    pitch: -0.2,
  },
  {
    id: 'mahishasura',
    name: 'Mahishasura',
    district: 'chamundi',
    label: 'MAHISHASURA',
    kn: 'ಮಹಿಷಾಸುರ',
    kind: 'heritage',
    story: 'Sword in one hand, cobra in the other. The story says the goddess defeated him on this hill, and Mysuru’s name goes back to his.',
    stand: [MAHISHASURA.x + 12, MAHISHASURA.z + 5],
    look: [MAHISHASURA.x, MAHISHASURA.z],
    pitch: -0.2,
  },
  {
    id: 'view',
    name: 'Mysuru from the hill',
    district: 'chamundi',
    label: 'THE VIEW',
    kn: 'ಬೆಟ್ಟದಿಂದ ಮೈಸೂರು',
    kind: 'nature',
    story: 'The hill rises about 1,060 metres above sea level, with the whole city spread out below the railing.',
    stand: [VIEW.x, VIEW.z - 0.4],
    look: [VIEW.x - 4, 160],
    pitch: 0.32,
  },
)

export const placeByLabel = (district: DistrictId, label: string) =>
  PLACES.find((p) => p.district === district && p.label === label) ?? null

// --- Devaraja Market ---------------------------------------------------------------------------------
// The eateries are real and loved; in town they're spread across the old city, so each card says where.
const stall = (kind: (typeof STALLS)[number][1]) => STALLS.find(([, k]) => k === kind)![0]
const counter = (id: Parameters<typeof eatery>[0]): Pick<Place, 'stand' | 'look' | 'pitch'> => ({
  stand: [eatery(id).x, SHOP_FRONT - 5.2],
  look: [eatery(id).x, SHOP_FRONT + 2],
  pitch: 0.1,
})
PLACES.push(
  {
    id: 'devaraja',
    name: 'Devaraja Market',
    district: 'market',
    label: 'DEVARAJA MARKET',
    kn: 'ದೇವರಾಜ ಮಾರುಕಟ್ಟೆ',
    kind: 'heritage',
    story: 'Selling flowers, fruit and spices since the 1880s, on ground where a canal once carried water to the palace. It took the name of Dodda Devaraja Wadeyar in 1925.',
    stand: [GATE.x, MARKET_FRONT + 8],
    look: [GATE.x, MARKET_FRONT - 2],
    pitch: 0.14,
  },
  {
    id: 'guru',
    name: 'Guru Sweet Mart',
    district: 'market',
    label: 'GURU SWEET MART',
    kn: 'ಗುರು ಸ್ವೀಟ್ ಮಾರ್ಟ್',
    kind: 'food',
    story: 'Mysore Pak is credited to Kakasura Madappa, a cook in the palace kitchens. His family opened this shop at the market corner in 1957 and still makes it here.',
    stand: [GURU.x, MARKET_FRONT + 5.6],
    look: [GURU.x, MARKET_FRONT - 1],
    pitch: 0.1,
  },
  {
    id: 'mallige',
    name: 'Mysore mallige',
    district: 'market',
    label: 'MYSORE MALLIGE',
    kn: 'ಮೈಸೂರು ಮಲ್ಲಿಗೆ',
    kind: 'street',
    story: "The city's own jasmine, sold by the arm's length and wound into the hair. Like the betel leaf and the rasabale banana, it carries a GI tag.",
    stand: [stall('mallige'), MARKET_FRONT + 5.4],
    look: [stall('mallige'), MARKET_FRONT],
  },
  {
    id: 'betel',
    name: 'Mysore betel leaf',
    district: 'market',
    label: 'MYSORE BETEL LEAF',
    kn: 'ಮೈಸೂರು ವೀಳ್ಯದೆಲೆ',
    kind: 'street',
    story: 'Tender, mild leaves stacked in fresh piles, with areca nut alongside. Mysore betel leaf is GI-tagged too.',
    stand: [stall('betel'), MARKET_FRONT + 5.4],
    look: [stall('betel'), MARKET_FRONT],
  },
  {
    id: 'rasabale',
    name: 'Nanjangud rasabale',
    district: 'market',
    label: 'NANJANGUD RASABALE',
    kn: 'ನಂಜನಗೂಡು ರಸಬಾಳೆ',
    kind: 'street',
    story: 'A small, sweet banana grown around Nanjangud, south of the city. The third GI tag on this footpath.',
    stand: [stall('banana'), MARKET_FRONT + 5.4],
    look: [stall('banana'), MARKET_FRONT],
  },
  {
    id: 'mylari',
    name: 'Vinayaka Mylari',
    district: 'market',
    label: 'VINAYAKA MYLARI',
    kn: 'ವಿನಾಯಕ ಮೈಲಾರಿ',
    kind: 'food',
    story: 'Soft dosa with a dab of white butter, coconut chutney and sagu, served since 1938. A few tables and a queue; it can sell out before dinner. The real one is on Nazarbad Main Road.',
    ...counter('mylari'),
  },
  {
    id: 'hanumanthu',
    name: 'Hotel Hanumanthu',
    district: 'market',
    label: 'HOTEL HANUMANTHU',
    kn: 'ಹನುಮಂತು ಹೋಟೆಲ್',
    kind: 'food',
    story: 'Mutton pulao cooked in big pots over a wood fire and served with sherva, since 1930. More than one shop uses the name; the old one is in Mandi Mohalla.',
    ...counter('hanumanthu'),
  },
  {
    id: 'rrr',
    name: 'Hotel RRR',
    district: 'market',
    label: 'HOTEL RRR',
    kn: 'ಹೋಟೆಲ್ ಆರ್ ಆರ್ ಆರ್',
    kind: 'food',
    story: 'Andhra meals on a banana leaf: rice, fiery curries, rasam and papad, refilled until you stop them. The real one is on Gandhi Square.',
    ...counter('rrr'),
  },
  {
    id: 'gtr',
    name: 'Gayathri Tiffin Room',
    district: 'market',
    label: 'GAYATHRI TIFFIN ROOM',
    kn: 'ಗಾಯತ್ರಿ ಟಿಫಿನ್ ರೂಂ',
    kind: 'food',
    story: 'Masala dose roasted in ghee, bisi bele bath and filter coffee. It started in 1940 and took the name GTR in 1950. The real one is in Chamundipuram.',
    ...counter('gtr'),
  },
  {
    id: 'churumuri',
    name: 'Churumuri',
    district: 'market',
    label: 'CHURUMURI CART',
    kn: 'ಚುರುಮುರಿ',
    kind: 'food',
    story: 'Puffed rice tossed with onion, tomato, lime and a little coconut oil, handed over in a paper cone. Every Mysuru street has a cart by evening.',
    stand: [CART.x - 1, CART.z - 5.5],
    look: [CART.x, CART.z],
    pitch: 0.16,
  },
)

// --- the rest of what you can walk up to -------------------------------------------------------------
// Real streets and buildings say so; the cafés, flats and studios drawn for the game say they're made up.
PLACES.push(
  {
    id: 'sayyajirao',
    name: 'Sayyaji Rao Road',
    district: 'palace',
    label: 'SAYYAJI RAO ROAD',
    kn: 'ಸಯ್ಯಾಜಿ ರಾವ್ ರಸ್ತೆ',
    kind: 'street',
    story: 'The old town’s main street is named for Sayajirao Gaekwad III of Baroda, a friend of Mysuru’s Maharaja, after his visit in 1893. Baroda has a Chamaraja Road in return. It runs north from K.R. Circle to Devaraja Market.',
    stand: (() => {
      const k = kerb('srr-n', 2, 0.6, 'L')
      return [k.x + k.nx * 1.5, k.z + k.nz * 1.5] as [number, number]
    })(),
    look: [-48.7, -54],
    map: 'Sayyaji Rao Road, Mysuru',
    wiki: 'Sayajirao Road',
  },
  {
    id: 'townhall',
    name: 'Town Hall',
    district: 'palace',
    label: 'TOWN HALL',
    kn: 'ಟೌನ್ ಹಾಲ್',
    kind: 'heritage',
    story: 'The Rangacharlu Memorial Hall, begun in 1884 in memory of Dewan C. V. Rangacharlu, looks over its grounds toward the clock tower. The building here is a stand-in.',
    stand: [TOWN_HALL.x, TOWN_HALL.z + TOWN_HALL.d / 2 + 9],
    look: [TOWN_HALL.x, TOWN_HALL.z],
    map: 'Rangacharlu Memorial Hall, Mysuru',
    wiki: 'C V Rangacharlu Memorial Hall',
  },
  {
    id: 'busstop',
    name: 'City bus stop',
    district: 'palace',
    label: 'CITY BUS STOP',
    kn: 'ಬಸ್ ನಿಲ್ದಾಣ',
    kind: 'street',
    story: 'KSRTC’s city buses run the old town from the City Bus Stand, right here on Albert Victor Road between K.R. Circle and the palace.',
    stand: front(BUS_STOP, 3.2),
    look: [BUS_STOP.x, BUS_STOP.z],
    map: 'Mysore City Bus Stand',
  },
  {
    id: 'paras',
    name: 'Indra Café’s Paras',
    district: 'palace',
    label: 'INDRA CAFÉ’S PARAS',
    kn: 'ಇಂದ್ರ ಕೆಫೆ ಪಾರಸ್',
    kind: 'food',
    story: 'An old-school tiffin room on Sayyaji Rao Road since 1956: ghee roast Mysore masala dose, quick service, and a sweet counter famous for its butter Mysore pak. It sits where the real one does, just up from K.R. Circle; the building here is a stand-in.',
    stand: lotPoint(LOTS.cafe, 14.5, -3.4),
    look: lotPoint(LOTS.cafe, 14.5, -11),
    map: 'Indra Cafe Paras, Sayyaji Rao Road, Mysuru',
  },
  {
    id: 'chandana',
    name: 'Chandana Labs',
    district: 'palace',
    label: 'CHANDANA LABS',
    kn: 'ಚಂದನ ಲ್ಯಾಬ್ಸ್',
    kind: 'street',
    story: 'A startup in an old two-storey house, the way plenty of Mysuru teams begin. Chandana means sandalwood; the company is made up.',
    stand: lotPoint(LOTS.labs, -15, 4.6),
    look: lotPoint(LOTS.labs, -15, 12),
  },
  {
    id: 'flowerstall',
    name: 'Flower and kumkum stall',
    district: 'palace',
    label: 'FLOWER & KUMKUM STALL',
    kn: 'ಹೂವು ಕುಂಕುಮ',
    kind: 'street',
    story: 'Marigold, jasmine and kumkum for the morning pooja. The biggest heaps in town are at Devaraja Market, just up Sayyaji Rao Road.',
    stand: front(MARKET_STALL, 3),
    look: [MARKET_STALL.x, MARKET_STALL.z],
    map: 'Devaraja Market, Mysuru',
  },
  {
    id: 'residency',
    name: 'Chamundi Residency',
    district: 'palace',
    label: 'CHAMUNDI RESIDENCY',
    kn: 'ಚಾಮುಂಡಿ ರೆಸಿಡೆನ್ಸಿ',
    kind: 'street',
    story: 'Flats above shops, washing on the balconies, a water tank on every roof. The building is made up; the street isn’t.',
    stand: lotPoint(LOTS.residency, -16, -3.6),
    look: lotPoint(LOTS.residency, -16, -12),
  },
  {
    id: 'anokhi',
    name: 'Anokhi Garden',
    district: 'gokulam',
    label: 'ANOKHI GARDEN',
    kn: 'ಅನೋಖಿ ಗಾರ್ಡನ್',
    kind: 'food',
    story: 'Where Gokulam goes after morning practice: a garden café and guesthouse with smoothie bowls, fresh juice and bread from its own oven, and yoga, kirtan and talks in the evenings. The building in the game is a stand-in.',
    stand: [-34, 4],
    look: [-34, 12],
    pitch: -0.12,
    map: 'Anokhi Garden, Gokulam, Mysuru',
  },
  {
    id: 'gokulampark',
    name: 'Gokulam park',
    district: 'gokulam',
    label: 'GOKULAM PARK',
    kn: 'ಗೋಕುಲಂ ಉದ್ಯಾನ',
    kind: 'nature',
    story: 'Neighbourhood parks fill up at walking hours, early and after five. This one is drawn for the game.',
    stand: [20, 15],
    look: [27.5, 24],
  },
  {
    id: 'durgabhavan',
    name: 'Hotel Sri Durga Bhavan',
    district: 'gokulam',
    label: 'SRI DURGA BHAVAN',
    kn: 'ಶ್ರೀ ದುರ್ಗಾ ಭವನ',
    kind: 'food',
    story: 'Gokulam’s breakfast stop from seven in the morning: dose, idli and vada, and banana buns, the sweet fried buns also called Mangalore buns. The real one is on 2nd Main Road, Gokulam 2nd Stage.',
    stand: [20, -4.5],
    look: [20, -12],
    map: 'Hotel Sri Durga Bhavan, Gokulam, Mysuru',
  },
  {
    id: 'fourthcross',
    name: '4th Cross, Gokulam',
    district: 'gokulam',
    label: '4TH CROSS',
    kn: '4ನೇ ಕ್ರಾಸ್',
    kind: 'street',
    story: 'Gokulam’s quiet cross streets are lined with homestays for the yoga students who come for months at a time.',
    stand: [0, -14],
    look: [0, -34],
    map: 'Gokulam, Mysuru',
  },
  {
    id: 'mggate',
    name: 'Manasagangotri',
    district: 'manasagangotri',
    label: 'MANASAGANGOTRI GATE',
    kn: 'ಮಾನಸಗಂಗೋತ್ರಿ',
    kind: 'college',
    story: 'The University of Mysore’s main campus. The poet Kuvempu gave it the name; he was the university’s vice-chancellor from 1956 to 1960.',
    stand: [0, GATE_Z - 6],
    look: [0, GATE_Z],
    pitch: 0.05,
    map: 'Manasagangotri, Mysuru',
    wiki: 'Manasagangotri',
  },
  {
    id: 'foot',
    name: 'Foot of the hill',
    district: 'chamundi',
    label: 'FOOT OF THE HILL',
    kn: 'ಬೆಟ್ಟದ ತಪ್ಪಲು',
    kind: 'street',
    story: 'Flower and pooja stalls where the steps begin. Set off early to beat the heat.',
    stand: [0, FOOT_Z + 8],
    look: [0, FOOT_Z - 10],
    map: 'Chamundi Hill steps, Mysuru',
  },
  {
    id: 'kumkum',
    name: 'Kumkum and turmeric',
    district: 'market',
    label: 'KUMKUM CONES',
    kn: 'ಕುಂಕುಮ ಅರಿಶಿನ',
    kind: 'street',
    story: 'Kumkum and turmeric heaped into cones, for temples and for home. Sold by the scoop.',
    stand: [stall('kumkum'), MARKET_FRONT + 5.4],
    look: [stall('kumkum'), MARKET_FRONT],
    map: 'Devaraja Market, Mysuru',
  },
)

// --- everyday Mysuru: the counters, cafés and corners people actually meet at. Real places; where the game moves
// one onto another street, the card says where it really is. ------------------------------------------------
PLACES.push(
  {
    id: 'chikkagadiyara',
    name: 'Chikka Gadiyara',
    district: 'market',
    label: 'CHIKKA GADIYARA',
    kn: 'ಚಿಕ್ಕ ಗಡಿಯಾರ',
    kind: 'heritage',
    story: 'The little clock: Dufferin Clock Tower, put up for Lord Dufferin’s visit in 1886, the first by a Viceroy. Smaller than Dodda Gadiyara but older and more ornate. Since 2012 it has stood in a tiled square with seats and fountains, at the market’s south gate near K. R. Circle.',
    stand: [CHIKKA.x + 14, 1.6],
    look: [CHIKKA.x, CHIKKA.z],
    pitch: -0.42,
    map: 'Chikka Gadiyara, Mysuru',
    wiki: 'Dufferin Clock Tower',
  },
  {
    id: 'soda',
    name: 'Brahmin’s Soda Factory',
    district: 'market',
    label: 'BRAHMIN’S SODA FACTORY',
    kind: 'food',
    story: 'Homemade sodas since 1934: sarsaparilla is the one to try, then the fruit salad with ice cream or the three-in-one sundae. Still a family counter, with machines that came from England. The real one is in Mandi Mohalla, off Old Bank Road.',
    stand: [SODA.x - 1, 2.2],
    look: [SODA.x, SHOP_FRONT],
    pitch: 0.06,
    map: 'Brahmins Soda Factory, Mysuru',
  },
  {
    id: 'kalidasa',
    name: 'Kalidasa Road',
    district: 'gokulam',
    label: 'KALIDASA ROAD',
    kn: 'ಕಾಳಿದಾಸ ರಸ್ತೆ',
    kind: 'street',
    story: 'Next door in VV Mohalla, the road Mysuru goes out on for coffee. Sutra Bistro, Westend Coffee and Kapoor’s Cafe are all on it or just off it, and college students fill them in the evenings.',
    stand: [KALIDASA_POST[0] - 1.5, KALIDASA_POST[1] + 6],
    look: [KALIDASA_POST[0], KALIDASA_POST[1]],
    pitch: 0.12,
    map: 'Kalidasa Road, Mysuru',
  },
  {
    id: 'malgudi',
    name: 'Malgudi Coffee Shop',
    district: 'manasagangotri',
    label: 'MALGUDI COFFEE SHOP',
    kn: 'ಮಾಲ್ಗುಡಿ ಕಾಫಿ',
    kind: 'food',
    story: 'Filter coffee, quiche and homemade cake in the Green Hotel, the Chittaranjan Palace built in 1916 for a Mysuru princess. The café is run entirely by women and has long been a university haunt. The real one is on Vinoba Road in Jayalakshmipuram, beside the campus.',
    stand: [GREEN.x + 2.5, 1.5],
    look: [GREEN.x, GREEN.wall + 4],
    pitch: 0.02,
    map: 'Malgudi Coffee Shop, The Green Hotel, Mysuru',
    wiki: 'Chittaranjan Palace',
  },
)

// --- places to stay: real backpacker hostels. The buildings are stand-ins; the links go to the real ones. ----
PLACES.push(
  {
    id: 'zostel',
    name: 'Zostel Mysore',
    district: 'gokulam',
    label: 'ZOSTEL MYSORE',
    kind: 'stay',
    story: 'The Indian hostel chain keeps its Mysuru house down a quiet lane in Gokulam: dorms and private rooms, a lawn on the ground floor and a rooftop to sit out on. The house in the game is a stand-in.',
    stand: [ZOSTEL.gate, -3.5],
    look: [ZOSTEL.gate - 1, gateLine(ZOSTEL) - 4],
    pitch: 0.12,
  },
  {
    id: 'borrbo',
    name: 'Palace Hostel by Borrbo',
    district: 'gokulam',
    label: 'PALACE HOSTEL BY BORRBO',
    kind: 'stay',
    story: 'An old three-storey house on 9th Cross, Gokulam 3rd Stage, now one of the biggest hostels in town. Adults only, with a room kept for yoga and a terrace up top. The house in the game is a stand-in.',
    stand: [BORRBO.gate, -3.5],
    look: [BORRBO.gate - 1, gateLine(BORRBO) - 4],
    pitch: 0.16,
  },
  {
    id: 'beedu',
    name: 'Beedu Backpackers Hostel',
    district: 'gokulam',
    label: 'BEEDU BACKPACKERS',
    kn: 'ಬೀಡು',
    kind: 'stay',
    story: 'Beedu is Kannada for a home, a place to settle. Opened in 2024 on 1st Main in Gokulam, about a kilometre from the yoga shalas: every room has its own bathroom, and there’s a terrace and a table-tennis table.',
    stand: [BEEDU.gate, -3.5],
    look: [BEEDU.gate - 1, gateLine(BEEDU) - 4],
    pitch: 0.16,
  },
  {
    id: 'roambaygk',
    name: 'Roambay Gokulam',
    district: 'gokulam',
    label: 'ROAMBAY GOKULAM',
    kind: 'stay',
    story: 'Roambay’s Gokulam house, a couple of doors from Palace Hostel on 9th Cross, in walking distance of most of the shalas. Dorms (one for women only) and a kitchen. The game sets it round the corner on 4th Cross.',
    stand: [gateAt(ROAMBAY_GK)[0] + 5.5, ROAMBAY_GK.gate],
    look: [gateAt(ROAMBAY_GK)[0] - 4, ROAMBAY_GK.gate - 1],
    pitch: 0.14,
  },
  {
    id: 'trippr',
    name: 'Trippr Mysuru',
    district: 'gokulam',
    label: 'TRIPPR MYSURU',
    kind: 'stay',
    story: 'Up past Gokulam in Hebbal, by Trinetra Circle and under a kilometre from the Ashtanga Yoga Institute. Among the cheapest beds in the city, with a shared kitchen and a games room.',
    stand: [1, TRIPPR.z + 4.6],
    look: [TRIPPR.x, TRIPPR.z + 4.4],
    pitch: 0.06,
  },
  {
    id: 'roambay',
    name: 'Roambay Hostels',
    district: 'market',
    label: 'ROAMBAY HOSTELS',
    kind: 'stay',
    story: 'A 115-year-old colonial bungalow on Dewans Road in Lakshmipuram, near the Double Tank: dorms, a garden, a small library, bikes to rent and room set aside for co-working. The game puts it at the end of the market lane; the real one is a short auto ride away.',
    stand: [ROAMBAY.x, -1],
    look: [ROAMBAY.x, SHOP_FRONT + 2],
    pitch: 0.12,
  },
  {
    id: 'xplorest',
    name: 'Xplorest',
    district: 'market',
    label: 'XPLOREST',
    kind: 'stay',
    story: 'A backpackers’ hostel by the Double Tank in Sunnadakeri, a neighbour of Roambay on Dewans Road. Mysuru Junction station is about a kilometre and a half away.',
    stand: [XPLOREST.x, 1],
    look: [XPLOREST.x, MARKET_FRONT - 2],
    pitch: 0.12,
  },
  {
    id: 'rahees',
    name: 'Rahees bi Roambay',
    district: 'market',
    label: 'RAHEES BI ROAMBAY',
    kind: 'stay',
    story: 'A backpacker house with a garden and a terrace on Ramaiah Road in Krishnamurthypuram, about three kilometres from the palace. The game sets it beside the other Roambay, at the market lane’s end.',
    stand: [RAHEES.x, 1],
    look: [RAHEES.x, MARKET_FRONT - 4],
    pitch: 0.14,
  },
  {
    id: 'leo',
    name: 'Leo Vishroam',
    district: 'manasagangotri',
    label: 'LEO VISHROAM',
    kind: 'stay',
    story: 'A small, newish hostel in Jayalakshmipuram, the neighbourhood beside the campus: six rooms, a garden and desks for people who work on the road. The game puts it at the end of University Road.',
    stand: [LEO.x, -1.5],
    look: [LEO.x, LEO.wall + 4],
    pitch: 0.14,
  },
)

// every district's portal tells you what it is, but the guide doesn't list five of them
for (const [district, pose] of [
  ['palace', PALACE_PORTAL],
  ['gokulam', GOKULAM_PORTAL],
  ['manasagangotri', MG_PORTAL],
  ['chamundi', CH_PORTAL],
  ['market', MK_PORTAL],
] as const) {
  PLACES.push({
    id: `portal-${district}`,
    name: 'The portal',
    district,
    label: 'PORTAL PLAZA',
    kn: 'ಪ್ರಯಾಣ',
    kind: 'street',
    story: 'Walk into the ring and pick where to go: the palace, Gokulam, the lake, the hill or the market. In the game they’re a step apart.',
    // in front of the ring, on the side it faces
    stand: [pose.x + Math.sin(pose.face) * 6.5, pose.z + Math.cos(pose.face) * 6.5],
    look: [pose.x, pose.z],
    quiet: true,
  })
}

// the real places on a map, and more to read where there is more
const DARSHAN = 'https://itms.kar.nic.in/hrcehome/eservices_search.php?activity=eservices&catcode=21&group_id=0&tid=58'
const LINKS: Record<string, Pick<Place, 'map' | 'wiki' | 'book'>> = {
  palace: { map: 'Mysore Palace', wiki: 'Mysore Palace' },
  clock: { map: 'Dodda Gadiyara, Mysuru', wiki: 'Dodda Gadiyara' },
  elephant: { wiki: 'Mysore Dasara' },
  mysorepak: { map: 'Sayyaji Rao Road, Mysuru', wiki: 'Mysore pak' },
  maharajas: { map: "Maharaja's College, Mysuru", wiki: "Maharaja's College, Mysore" },
  mmc: { map: 'Mysore Medical College and Research Institute', wiki: 'Mysore Medical College and Research Institute' },
  maharanis: { map: "Maharani's College, Mysuru" },
  cava: { map: 'Chamarajendra Academy of Visual Arts, Mysuru', wiki: 'Chamarajendra Academy of Visual Arts' },
  vvce: { map: 'Vidyavardhaka College of Engineering, Mysuru', wiki: 'Vidyavardhaka College of Engineering' },
  nie: { map: 'The National Institute of Engineering, Mysuru', wiki: 'National Institute of Engineering, Mysore' },
  kere: { map: 'Kukkarahalli Lake, Mysuru', wiki: 'Kukkarahalli Lake' },
  crawford: { map: 'Crawford Hall, Mysuru', wiki: 'University of Mysore' },
  sjce: { map: 'JSS Science and Technology University, Mysuru', wiki: 'JSS Science and Technology University' },
  aiish: { map: 'All India Institute of Speech and Hearing, Mysuru', wiki: 'All India Institute of Speech and Hearing' },
  steps: { map: 'Chamundi Hill steps, Mysuru', wiki: 'Chamundi Hills' },
  nandi: { map: 'Nandi statue, Chamundi Hill, Mysuru', wiki: 'Chamundi Hills' },
  temple: { map: 'Sri Chamundeshwari Temple, Chamundi Hill, Mysuru', wiki: 'Chamundeshwari Temple', book: { label: 'TICKETS & SEVAS', url: DARSHAN } },
  mahishasura: { map: 'Mahishasura statue, Chamundi Hill, Mysuru', wiki: 'Mahishasura' },
  view: { map: 'Chamundi Hill, Mysuru', wiki: 'Chamundi Hills' },
  devaraja: { map: 'Devaraja Market, Mysuru', wiki: 'Devaraja Market' },
  guru: { map: 'Guru Sweet Mart, Sayyaji Rao Road, Mysuru', wiki: 'Mysore pak' },
  mallige: { map: 'Devaraja Market, Mysuru', wiki: 'Mysore Mallige' },
  betel: { map: 'Devaraja Market, Mysuru', wiki: 'Mysore betel leaf' },
  rasabale: { map: 'Devaraja Market, Mysuru', wiki: 'Nanjanagud banana' },
  mylari: { map: 'Original Vinayaka Mylari, Nazarbad, Mysuru' },
  hanumanthu: { map: 'Hotel Hanumanthu, Mandi Mohalla, Mysuru' },
  rrr: { map: 'Hotel RRR, Gandhi Square, Mysuru' },
  gtr: { map: 'Gayathri Tiffin Room, Chamundipuram, Mysuru' },
  churumuri: { wiki: 'Churumuri' },
  zostel: { map: 'Zostel Mysore, Gokulam, Mysuru', book: { label: 'BOOK A BED', url: 'https://www.zostel.com/zostel/mysore' } },
  borrbo: { map: 'Palace Hostel by Borrbo, 9th Cross Road, Gokulam 3rd Stage, Mysuru', book: { label: 'BOOK A BED', url: 'https://www.hostelworld.com/hostels/p/323526/palace-hostel-by-borrbo/' } },
  roambay: { map: 'Roambay Hostels, Dewans Road, Lakshmipuram, Mysuru', book: { label: 'BOOK A BED', url: 'https://www.hostelworld.com/hostels/p/302356/roambay-hostels/' } },
  xplorest: { map: 'Xplorest hostel, Dewans Road, Sunnadakeri, Mysuru', book: { label: 'BOOK A BED', url: 'https://www.hostelworld.com/hostels/p/322533/xplorest/' } },
  beedu: { map: 'Beedu Backpackers Hostel, Gokulam, Mysuru', book: { label: 'BOOK A BED', url: 'https://www.hostelworld.com/hostels/p/328412/beedu-hostel/' } },
  roambaygk: { map: 'Roambay Gokulam, 9th Cross Road, Gokulam 3rd Stage, Mysuru', book: { label: 'BOOK A BED', url: 'https://www.hostelworld.com/hostels/p/328629/roambay-gokulam/' } },
  trippr: { map: 'Trippr Mysuru, Trinetra Circle, Hebbal, Mysuru', book: { label: 'COMPARE PRICES', url: 'https://www.hostelz.com/hostel/505437-Trippr-Mysuru' } },
  rahees: { map: 'Rahees Bi Roambay, Ramaiah Road, Mysuru', book: { label: 'BOOK A BED', url: 'https://www.hostelworld.com/hostels/p/319006/rahees-bi-roambay/' } },
  leo: { map: 'Leo Vishroam, Jayalakshmipuram, Mysuru', book: { label: 'BOOK A BED', url: 'https://www.hostelworld.com/hostels/p/329383/leo-vishroam/' } },
}
for (const p of PLACES) Object.assign(p, LINKS[p.id] ?? {})

export const KIND_LABEL: Record<Place['kind'], string> = {
  heritage: 'HERITAGE',
  college: 'COLLEGE',
  food: 'FOOD',
  nature: 'NATURE',
  street: 'STREET',
  stay: 'STAY',
  work: 'CO-WORKING',
}

/** Rotating lines while the city loads. */
export const LOADING_LINES = [
  'Switching on 100,000 bulbs…',
  'Winding the Dodda Gadiyara…',
  'Frying the first batch of Mysore Pak…',
  'Ringing the Trin Trin bells…',
  'Waking the storks on Kukkarahalli…',
  'Ironing the silk at the shop counters…',
  'Pouring the filter coffee…',
  'Dressing the elephant for Dasara…',
  'Stringing the morning mallige…',
  'Buttering the first dosa at Mylari…',
]
