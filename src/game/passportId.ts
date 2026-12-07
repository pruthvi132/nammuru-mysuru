// A resident's passport details, worked out from who they are: the number, the name lines and the two
// machine-readable lines at the foot of the page (ICAO 9303 style, with real check digits).

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ' // no 0/O, 1/I

/** A stable passport number from an id: MYS + seven characters. */
export function passportNo(id: string) {
  let h = 2166136261
  for (const c of id) {
    h ^= c.charCodeAt(0)
    h = Math.imul(h, 16777619) >>> 0
  }
  let out = ''
  for (let i = 0; i < 7; i++) {
    out += ALPHABET[h % ALPHABET.length]
    h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0
  }
  return `MYS${out}`
}

/** Surname is the last word; everything before it is the given names. One word: that's the surname. */
export function splitName(name: string): { surname: string; given: string } {
  const words = name.trim().toUpperCase().split(/\s+/).filter(Boolean)
  if (words.length <= 1) return { surname: words[0] ?? '', given: '' }
  return { surname: words[words.length - 1], given: words.slice(0, -1).join(' ') }
}

const mrzChars = (s: string) =>
  s
    .toUpperCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Z0-9]+/g, '<')

/** ICAO 9303 check digit: weights 7, 3, 1; digits as themselves, letters A=10…Z=35, '<' = 0. */
export function checkDigit(s: string) {
  const w = [7, 3, 1]
  let sum = 0
  ;[...s].forEach((ch, i) => {
    const v = ch === '<' ? 0 : /\d/.test(ch) ? +ch : ch.charCodeAt(0) - 55
    sum += v * w[i % 3]
  })
  return String(sum % 10)
}

const pad = (s: string, n = 44) => (s + '<'.repeat(n)).slice(0, n)

/** The two machine-readable lines: type, issuer and name; then number, check digit, issuer and resident-since date. */
export function mrz(id: string, name: string, since?: number) {
  const { surname, given } = splitName(name)
  const line1 = pad(`P<MYS${mrzChars(surname)}<<${mrzChars(given)}`)
  const no = passportNo(id)
  const d = since ? new Date(since) : null
  const yymmdd = d ? `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}` : '<<<<<<'
  const line2 = pad(`${no}${checkDigit(no)}MYS${yymmdd}${checkDigit(yymmdd)}<`)
  return [line1, line2] as const
}
