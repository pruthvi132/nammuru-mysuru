'use client'

import { BUNTING_Z, COLLEGES, COLLEGE_SIGNPOST, ELEPHANT, FILLERS, TRIN_TRIN } from '../layout'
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
import { Bunting, DasaraElephant, TrinTrinDock } from './mysuru/Dasara'
import { ClockHands, ClockTower, MarketStall, Tonga } from './mysuru/Street'
import { Coworks } from './mysuru/Cowork'
import { coworksIn } from '../coworking'

export function World() {
  return (
    <>
      <StaticMerge>
        <Ground />
        <Darshini />
        <ShopRow />
        <Apartment />
        <StartupHouse />
        <Coworks list={coworksIn('palace')} />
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
        <TrinTrinDock p={[TRIN_TRIN.x, 0, TRIN_TRIN.z]} rot={TRIN_TRIN.rot} />
        <DasaraElephant p={[ELEPHANT.x, 0.15, ELEPHANT.z]} rot={ELEPHANT.rot} s={1.3} />
        {BUNTING_Z.map((z) => (
          <Bunting key={z} from={[-7.3, z]} to={[7.3, z]} />
        ))}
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
