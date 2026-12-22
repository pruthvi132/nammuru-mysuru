'use client'

import type { ReactNode } from 'react'
import { BUNTING, COLLEGES, COLLEGE_SIGNPOST, ELEPHANT, FILLERS, LOTS, SHOPS, TOWN_HALL, TRIN_TRIN } from '../layout'
import { PALACE_PORTAL } from '../districts/palace'
import { lotGroup, type Lot } from '../districts/palace/lots'
import { Portal } from './Portal'
import { Apartment } from './Apartment'
import { Background } from './Background'
import { Building } from './Building'
import { BusStop } from './BusStop'
import { Darshini } from './Darshini'
import { Park } from './Park'
import { StreetLife } from './Props'
import { RoadNet } from './RoadNet'
import { ShopUnit } from './ShopRow'
import { StartupHouse } from './StartupHouse'
import { StaticMerge } from './StaticMerge'
import { StreetPoles } from './StreetPoles'
import { StreetTrees } from './Trees'
import { PalaceLights } from './mysuru/Palace'
import { College, CollegeSignpost } from './mysuru/College'
import { Bunting, DasaraElephant, TrinTrinDock } from './mysuru/Dasara'
import { ClockHands, ClockTower, MarketStall, Tonga } from './mysuru/Street'
import { Coworks } from './mysuru/Cowork'
import { BusStand, CircleStatues } from './mysuru/PalaceStreets'
import { coworksIn } from '../coworking'

/** Draws a scene built in the old crossroads frame on its real street. */
function OnStreet({ lot, children }: { lot: Lot; children: ReactNode }) {
  const g = lotGroup(lot)
  return (
    <group position={g.position} rotation={g.rotation} scale={g.scale}>
      {children}
    </group>
  )
}

export function World() {
  return (
    <>
      <StaticMerge>
        <OnStreet lot={LOTS.cafe}>
          <Darshini />
        </OnStreet>
        {SHOPS.map((s, i) => (
          <OnStreet key={s.x} lot={LOTS.shops[i]}>
            <ShopUnit {...s} />
          </OnStreet>
        ))}
        <OnStreet lot={LOTS.residency}>
          <Apartment />
        </OnStreet>
        <OnStreet lot={LOTS.labs}>
          <StartupHouse />
        </OnStreet>
        <OnStreet lot={LOTS.park}>
          <Park />
        </OnStreet>
        <Coworks list={coworksIn('palace')} />
        <BusStop />
        <BusStand />
        <CircleStatues />
        {FILLERS.map((b) => (
          <Building key={b.seed} {...b} />
        ))}
        <StreetPoles />
        <StreetTrees />
        <StreetLife cross={false} />
        {COLLEGES.map((c) => (
          <College key={c.id} {...c} />
        ))}
        <College {...TOWN_HALL} />
        <CollegeSignpost {...COLLEGE_SIGNPOST} />
        <TrinTrinDock p={[TRIN_TRIN.x, 0, TRIN_TRIN.z]} rot={TRIN_TRIN.rot} />
        <DasaraElephant p={[ELEPHANT.x, 0.15, ELEPHANT.z]} rot={ELEPHANT.rot} s={1.3} />
        {BUNTING.map(([from, to], i) => (
          <Bunting key={i} from={from} to={to} />
        ))}
        <ClockTower />
        <MarketStall />
        <Tonga />
        <Background palace />
      </StaticMerge>
      <RoadNet />
      <ClockHands />
      <PalaceLights />
      <Portal pose={PALACE_PORTAL} />
    </>
  )
}
