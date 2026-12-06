// DAY ZERO missions (CLAUDE.md "Day Zero missions"): four first things a new member does in the city.
// The rules, as plain functions (tested in missions.test.ts); the store that follows the game is missionsStore.ts.

import { HOSTED } from '../lib/hosting'

export type MissionId = 'note' | 'reach' | 'cross' | 'invite'

type Mission = { id: MissionId; title: string; hint: string; bonus?: boolean }

const BASE: Mission[] = [
  { id: 'note', title: 'PUT YOUR NOTE UP', hint: 'Tell the street what you’re here for.' },
  { id: 'reach', title: 'OFF THE USUAL PATH', hint: 'Walk up to someone whose note you like and say hi.' },
  { id: 'cross', title: 'CROSS OVER', hint: 'Take the portal to another district.' },
  { id: 'invite', title: 'PASS IT ON', hint: 'Share one of your invite codes.', bonus: true },
]

/** The hosted build has no invite codes or connect requests: say hi in chats, and talk at the katte. */
const HOSTED_COPY: Partial<Record<MissionId, Partial<Mission>>> = {
  note: { title: 'SHARE YOUR WORK', hint: 'Put one piece of work on the wall (B).' },
  reach: { title: 'SAY HI', hint: 'Open a resident’s card and send them a hello.' },
  cross: { hint: 'Take the portal to another part of the city.' },
  invite: { title: 'SAY NAMASKARA', hint: 'Post one line at the katte (K).' },
}

export const MISSIONS: Mission[] = BASE.map((m) => (HOSTED && HOSTED_COPY[m.id] ? { ...m, ...HOSTED_COPY[m.id] } : m))

/** Newly true facts join the done list (in mission order); nothing ever leaves it. */
export function latch(done: MissionId[], facts: Partial<Record<MissionId, boolean>>): MissionId[] {
  const next = MISSIONS.filter((m) => done.includes(m.id) || facts[m.id]).map((m) => m.id)
  return next.length === done.length ? done : next
}

/** The first mission not done yet, or null when they all are. */
export const currentMission = (done: MissionId[]): MissionId | null => MISSIONS.find((m) => !done.includes(m.id))?.id ?? null

export const allDone = (done: MissionId[]) => currentMission(done) === null
