// AMBA VILAS ILLUMINATION (Nammuru Mysuru). Mysore Palace switches on its bulbs from 7 to 8 pm on
// Sundays and public holidays, and every evening through Dasara. The city runs on Mysuru's real clock
// (time.ts), so in the game the palace lights up when it does in the city.
//
// URL flags: "?lights" (or "?dasara") lights it whenever it's dark, any day. Try "?time=19:15&lights".

const params = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search)
let forced = !!params && (params.has('lights') || params.has('dasara'))

/** The "palace lights" moment on the title screen lights it whenever it's dark. */
export function forceLights(on: boolean) {
  forced = on || (!!params && (params.has('lights') || params.has('dasara')))
}

/** Day of the week in Mysuru (IST, UTC+5:30): 0 = Sunday. */
export const mysuruWeekday = (ms: number) => new Date(ms + 5.5 * 3_600_000).getUTCDay()

/** 1 while the palace should be lit, else 0. `hour` is the city's clock (0–24). */
export function palaceLitTarget(hour: number, ms = Date.now()): 0 | 1 {
  if (forced) return hour >= 18.75 || hour < 5.5 ? 1 : 0
  return mysuruWeekday(ms) === 0 && hour >= 19 && hour < 20 ? 1 : 0
}

/** Shared, eased 0–1 value the bulbs read every frame (set by PalaceLights). */
export const palaceGlow = { value: 0 }
