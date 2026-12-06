// When Amba Vilas Palace lights up next: Sundays 7–8 PM, Mysuru time (IST, UTC+5:30).

/** Ms until the next Sunday 7 PM in Mysuru (0 while it's lit). */
export function untilLights(now = Date.now()) {
  const ist = new Date(now + 5.5 * 3_600_000)
  const day = ist.getUTCDay()
  const h = ist.getUTCHours() + ist.getUTCMinutes() / 60
  if (day === 0 && h >= 19 && h < 20) return 0
  let days = (7 - day) % 7
  if (day === 0 && h >= 20) days = 7
  const target = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + days, 19, 0) - 5.5 * 3_600_000
  return target - now
}

export function lightsLabel(ms: number) {
  if (ms <= 0) return 'LIT RIGHT NOW'
  const h = Math.floor(ms / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  if (h >= 24) return `IN ${Math.floor(h / 24)}D ${h % 24}H`
  if (h > 0) return `IN ${h}H ${m}M`
  return `IN ${m} MIN`
}

