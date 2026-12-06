'use client'

import { COLLEGES, COLLEGE_SIGNPOST, FILLERS } from '../layout'
import { PALACE_PORTAL } from '../districts/palace'
import { Portal } from './Portal'
import { Apartment } from './Apartment'
import { Background } from './Background'
import { Building } from './Building'
import { BusStop } from './BusStop'
import { Darshini } from './Darshini'
import { Ground, Kerbs } from './Ground'
import { Park } from './Park'
import { StreetLife } from './Props'
import { ShopRow } from './ShopRow'
import { StartupHouse } from './StartupHouse'
import { StaticMerge } from './StaticMerge'
import { StreetPoles } from './StreetPoles'
import { StreetTrees } from './Trees'
import { PalaceLights } from './mysuru/Palace'
import { College, CollegeSignpost } from './mysuru/College'
import { ClockHands, ClockTower, MarketStall, Tonga } from './mysuru/Street'

export function World() {
  return (
    <>
      <StaticMerge>
        <Ground />
        <Darshini />
        <ShopRow />
        <Apartment />
        <StartupHouse />
        <Park />
        <BusStop />
        {FILLERS.map((b) => (
          <Building key={b.seed} {...b} />
        ))}
        <StreetPoles />
        <StreetTrees />
        <StreetLife />
        {COLLEGES.map((c) => (
          <College key={c.id} {...c} />
        ))}
        <CollegeSignpost {...COLLEGE_SIGNPOST} />
        <ClockTower />
        <MarketStall />
        <Tonga />
        <Background palace />
      </StaticMerge>
      <Kerbs />
      <ClockHands />
      <PalaceLights />
      <Portal pose={PALACE_PORTAL} />
    </>
  )
}
