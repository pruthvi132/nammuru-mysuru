'use client'

import { useGame } from '../store'
import { World as PalaceWorld } from './World'
import { GokulamWorld } from '../districts/gokulam/World'

/** Only the active district is mounted — travelling unmounts the old one. */
export function DistrictWorld() {
  const district = useGame((s) => s.district)
  if (district === 'gokulam') return <GokulamWorld key="gokulam" />
  return <PalaceWorld key="palace" />
}
