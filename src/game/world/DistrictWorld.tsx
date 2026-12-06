'use client'

import { useGame } from '../store'
import { World as PalaceWorld } from './World'
import { GokulamWorld } from '../districts/gokulam/World'
import { ManasagangotriWorld } from '../districts/manasagangotri/World'
import { ChamundiWorld } from '../districts/chamundi/World'
import { MarketWorld } from '../districts/market/World'

/** Only the active district is mounted — travelling unmounts the old one. */
export function DistrictWorld() {
  const district = useGame((s) => s.district)
  if (district === 'gokulam') return <GokulamWorld key="gokulam" />
  if (district === 'manasagangotri') return <ManasagangotriWorld key="manasagangotri" />
  if (district === 'chamundi') return <ChamundiWorld key="chamundi" />
  if (district === 'market') return <MarketWorld key="market" />
  return <PalaceWorld key="palace" />
}
