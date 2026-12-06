import { C } from '@/lib/palette'

// The districts of the city (CLAUDE.md Phase 6). Built one at a time —
// unbuilt districts show as "coming soon" at the portal.

export type DistrictId = 'palace' | 'gokulam' | 'vijayanagar' | 'manasagangotri' | 'chamundi' | 'market'

export type DistrictInfo = {
  id: DistrictId
  /** Matches a profile's `location`. */
  name: string
  title: string
  kn: string
  identity: string
  accent: string
  built: boolean
}

export const DISTRICTS: DistrictInfo[] = [
  { id: 'palace', name: 'Palace Quarter', title: 'PALACE QUARTER', kn: 'ಅರಮನೆ ಪ್ರದೇಶ', identity: 'Heritage · Craft · Founder district', accent: C.SILK_MAROON, built: true },
  { id: 'gokulam', name: 'Gokulam', title: 'GOKULAM', kn: 'ಗೋಕುಲಂ', identity: 'Café · Yoga · Indie builder district', accent: '#1F8A70', built: true },
  { id: 'vijayanagar', name: 'Vijayanagar', title: 'VIJAYANAGAR', kn: 'ವಿಜಯನಗರ', identity: 'New Mysuru · Startup district', accent: C.BMTC_BLUE, built: false },
  { id: 'manasagangotri', name: 'Manasagangotri', title: 'MANASAGANGOTRI', kn: 'ಮಾನಸಗಂಗೋತ್ರಿ', identity: 'Campus · Lake · Students district', accent: '#3E5C8A', built: true },
  { id: 'chamundi', name: 'Chamundi Hill', title: 'CHAMUNDI HILL', kn: 'ಚಾಮುಂಡಿ ಬೆಟ್ಟ', identity: 'Temple · Nandi · 1,000 steps', accent: C.TERRACOTTA, built: true },
  { id: 'market', name: 'Devaraja Market', title: 'DEVARAJA MARKET', kn: 'ದೇವರಾಜ ಮಾರುಕಟ್ಟೆ', identity: 'Food · Flowers · Old town', accent: C.TURMERIC, built: true },
]

export const districtInfo = (id: DistrictId) => DISTRICTS.find((d) => d.id === id)!

/** Where a person lives in the game. Unknown / legacy locations count as the Palace Quarter. */
export function districtOfLocation(location: string): DistrictInfo {
  return DISTRICTS.find((d) => d.name.toLowerCase() === location.toLowerCase()) ?? DISTRICTS[0]
}

/**
 * Where someone says they are. profiles.location is one text field (≤ 40): a district's name, another
 * area of Mysuru as typed ("Saraswathipuram"), or another city with a leading "@" ("@Pune"). Anything that
 * isn't a built district visits the Palace Quarter.
 */
export type PlaceKind = 'district' | 'blr' | 'city'
export const CITY_MARK = '@'

export function placeKind(location: string): PlaceKind {
  if (location.startsWith(CITY_MARK)) return 'city'
  return DISTRICTS.some((d) => d.name.toLowerCase() === location.toLowerCase()) ? 'district' : 'blr'
}

/** The place as typed, without the city mark. */
export const placeName = (location: string) => (location.startsWith(CITY_MARK) ? location.slice(1) : location)

/** For display: "Saraswathipuram, Mysuru" · "Pune". */
export const placeLabel = (location: string) =>
  placeKind(location) === 'city' ? placeName(location) : `${placeName(location)}, Mysuru`

/** The district a person actually appears in right now (visitors stay in the Palace Quarter). */
export function homeDistrict(location: string): DistrictId {
  const d = districtOfLocation(location)
  return d.built ? d.id : 'palace'
}
