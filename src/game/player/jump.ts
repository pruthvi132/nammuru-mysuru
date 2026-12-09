import type { DistrictId } from '../districts/registry'

// FAST TRAVEL inside the city (Nammuru): put the player at a stand point, looking at something.
// Read by Player's frame loop once you're in `district`, so a jump to another district waits out the portal.
// yaw is the camera's: 0 looks down −Z.

export type Jump = { district: DistrictId; x: number; z: number; yaw: number; pitch: number }
export const jump: { to: Jump | null } = { to: null }

/** The camera yaw that looks from (x, z) toward (tx, tz). */
export const yawTo = (x: number, z: number, tx: number, tz: number) => Math.atan2(-(tx - x), -(tz - z))

export function requestJump(district: DistrictId, x: number, z: number, tx: number, tz: number, pitch = 0.16) {
  // the same range the look controls allow; steeper and the follow camera ends up in the ground or a wall
  jump.to = { district, x, z, yaw: yawTo(x, z, tx, tz), pitch: Math.min(0.8, Math.max(-0.2, pitch)) }
}

// dev: jump from the console or a test (window.__jump('gokulam', x, z, tx, tz))
if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') (window as unknown as { __jump?: typeof requestJump }).__jump = requestJump
