// Registers every built district (import once, early). Koramangala is the default.
import './palace'
import './gokulam'
import './manasagangotri'
import './chamundi'
import './market'
import { activateDistrict } from './active'

activateDistrict('palace')
