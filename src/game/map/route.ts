import { create } from 'zustand'
import type { DistrictId } from '../districts/registry'
import { useGame } from '../store'

// DIRECTIONS: where you asked to be taken, and the walk there as the pathfinder sees it from where you stand now.
// RouteLine (in the scene) keeps `path` fresh and draws it on the road; RouteBanner reads it out like a maps app.

export type RouteDest = { x: number; z: number; label: string; district: DistrictId }
export type Turn = { dir: 'left' | 'right' | 'straight'; inM: number }

type RouteState = {
  dest: RouteDest | null
  /** from you to the destination, world XZ */
  path: [number, number][]
  /** metres still to walk */
  left: number
  /** set for a few seconds after you arrive */
  arrived: string | null
  go: (d: RouteDest) => void
  clear: () => void
}

export const useRoute = create<RouteState>((set) => ({
  dest: null,
  path: [],
  left: 0,
  arrived: null,
  go: (dest) => {
    // one guide at a time: directions take over from following someone
    if (useGame.getState().trackId) useGame.getState().stopTracking()
    set({ dest, path: [], left: 0, arrived: null })
  },
  clear: () => set({ dest: null, path: [], left: 0 }),
}))

/** Mysuru walking pace, about 4.8 km/h, so minutes read true to the distance. */
export const minutesFor = (m: number) => Math.max(1, Math.round(m / 80))

export function pathLength(path: [number, number][]) {
  let d = 0
  for (let i = 1; i < path.length; i++) d += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])
  return d
}

/**
 * The next turn worth mentioning: the first bend of more than 30° along the path, how far ahead, and which way
 * (north-up: a clockwise bend is a right turn). Straight on when there's none before you arrive.
 */
export function nextTurn(path: [number, number][]): Turn {
  let walked = 0
  let prev: [number, number] | null = null // heading of the last stretch long enough to count
  for (let i = 1; i < path.length; i++) {
    const dx = path[i][0] - path[i - 1][0]
    const dz = path[i][1] - path[i - 1][1]
    const len = Math.hypot(dx, dz)
    if (len >= 0.4) {
      const h: [number, number] = [dx / len, dz / len]
      if (prev && prev[0] * h[0] + prev[1] * h[1] < Math.cos((30 * Math.PI) / 180))
        return { dir: prev[0] * h[1] - prev[1] * h[0] > 0 ? 'right' : 'left', inM: walked }
      prev = h
    }
    walked += len
  }
  return { dir: 'straight', inM: walked }
}

/** "12 M", "1.2 KM": distances as a map app says them. */
export const metres = (m: number) => (m < 1000 ? `${Math.max(1, Math.round(m / 5) * 5)} M` : `${(m / 1000).toFixed(1)} KM`)
