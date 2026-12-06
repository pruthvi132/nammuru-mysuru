import type { DistrictId } from '../districts/registry'
import { FOOT_Z, GOPURAM, MAHISHASURA, NANDI, STAIR, TOP_Z, VIEW } from '../districts/chamundi/layout'

// THE WALK GUIDE (Nammuru): places worth stopping at, one true line each, and where to stand to see them.
// Stories are checked facts about the real places; the cafés and studios in the game are made up and say so.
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
  kind: 'heritage' | 'college' | 'food' | 'nature' | 'street'
  story: string
  stand: [number, number]
  look: [number, number]
  pitch?: number
}

export const PLACES: Place[] = [
  // --- Palace Quarter ------------------------------------------------------------------------------
  {
    id: 'palace',
    name: 'Amba Vilas Palace',
    district: 'palace',
    label: 'PALACE ROAD',
    kn: 'ಅಂಬಾ ವಿಲಾಸ ಅರಮನೆ',
    kind: 'heritage',
    story: 'Amba Vilas Palace switches on nearly 100,000 bulbs on Sundays and public holidays, 7 to 8 PM. Stand here and look down the road.',
    stand: [0, -50],
    look: [0, -150],
    pitch: 0.04,
  },
  {
    id: 'clock',
    name: 'Dodda Gadiyara',
    district: 'palace',
    label: 'DODDA GADIYARA',
    kn: 'ದೊಡ್ಡ ಗಡಿಯಾರ',
    kind: 'heritage',
    story: 'The big clock tower: 75 feet tall, built in 1927, with Kannada numerals on its face. Look up at the dial.',
    stand: [20, 35],
    look: [20, 20],
    pitch: -0.5,
  },
  {
    id: 'elephant',
    name: 'Jamboo Savari',
    district: 'palace',
    label: 'JAMBOO SAVARI',
    kn: 'ಜಂಬೂ ಸವಾರಿ',
    kind: 'heritage',
    story: 'At Dasara an elephant carries the 750 kg golden howdah from the palace to Bannimantap. This one is in full dress.',
    stand: [-3, -50],
    look: [-15, -80],
    pitch: 0.06,
  },
  {
    id: 'trintrin',
    name: 'Trin Trin',
    district: 'palace',
    label: 'TRIN TRIN',
    kn: 'ಟ್ರಿನ್ ಟ್ರಿನ್',
    kind: 'street',
    story: 'India’s first public bicycle share, launched here in 2017. The yellow bikes are named after the sound of their bells.',
    stand: [16.8, 3.2],
    look: [16.8, 7.4],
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
    stand: [2.5, -23],
    look: [-3.6, -27],
  },
  {
    id: 'mysorepak',
    name: 'Mysore Pak and silk row',
    district: 'palace',
    label: 'SAYYAJI RAO ROAD',
    kn: 'ಮೈಸೂರು ಪಾಕ್',
    kind: 'food',
    story: 'Mysore Pak, silk and sandalwood on one shopfront row. The pak, the story goes, was first made in the palace kitchens.',
    stand: [33, -3.6],
    look: [33, -12],
    pitch: 0.12,
  },
  {
    id: 'maharajas',
    name: "Maharaja's College",
    district: 'palace',
    label: "MAHARAJA'S COLLEGE",
    kn: 'ಮಹಾರಾಜ ಕಾಲೇಜು',
    kind: 'college',
    story: 'R. K. Narayan studied here and Radhakrishnan taught philosophy here from 1918 to 1921. Kuvempu taught here too.',
    stand: [-6, -31],
    look: [-14.5, -31],
  },
  {
    id: 'mmc',
    name: 'Mysore Medical College',
    district: 'palace',
    label: 'MYSORE MEDICAL COLLEGE',
    kn: 'ಮೈಸೂರು ವೈದ್ಯಕೀಯ ಕಾಲೇಜು',
    kind: 'college',
    story: 'Founded in 1924. Find it on the east side of the quarter, past the shops.',
    stand: [38.5, 5.5],
    look: [38.5, 14],
  },
  {
    id: 'maharanis',
    name: "Maharani's College",
    district: 'palace',
    label: "MAHARANI'S COLLEGE",
    kn: 'ಮಹಾರಾಣಿ ಕಾಲೇಜು',
    kind: 'college',
    story: 'Arts, science and commerce, a short walk south toward the palace.',
    stand: [6.5, -46],
    look: [14.5, -46],
  },
  {
    id: 'cava',
    name: 'CAVA, Academy of Visual Arts',
    district: 'palace',
    label: 'CAVA · ACADEMY OF VISUAL ARTS',
    kn: 'ಚಾಮರಾಜೇಂದ್ರ ದೃಶ್ಯಕಲಾ ಅಕಾಡೆಮಿ',
    kind: 'college',
    story: 'Began in 1906 as the Chamarajendra Technical Institute. Students’ sculptures stand out front.',
    stand: [-31.5, 5.5],
    look: [-31.5, 14],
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
    stand: [-3, TOP_Z - 2.6],
    look: [GOPURAM.x, GOPURAM.z],
    pitch: -0.48,
  },
  {
    id: 'mahishasura',
    name: 'Mahishasura',
    district: 'chamundi',
    label: 'MAHISHASURA',
    kn: 'ಮಹಿಷಾಸುರ',
    kind: 'heritage',
    story: 'Sword in one hand, cobra in the other. The story says the goddess defeated him on this hill, and Mysuru’s name goes back to his.',
    stand: [MAHISHASURA.x + 6.2, TOP_Z - 1.6],
    look: [MAHISHASURA.x, MAHISHASURA.z],
    pitch: -0.42,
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

export const KIND_LABEL: Record<Place['kind'], string> = {
  heritage: 'HERITAGE',
  college: 'COLLEGE',
  food: 'FOOD',
  nature: 'NATURE',
  street: 'STREET',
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
]
