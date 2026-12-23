import * as THREE from 'three'
import { C } from '@/lib/palette'
import { SURF_BUMP, SURF_DETAIL, SURF_NOISE, applySurface, surfaceKindOf, type Surface, type SurfaceKind } from './scene/surfaces'
import { applyInterior, windowRoomOf, type WindowRoom } from './scene/windows'

// Shared, cached materials. Same color + settings => same material instance,
// which lets StaticMerge collapse the city into a handful of draw calls.

type MatOpts = {
  rough?: number
  metal?: number
  /** Street weathering at the foot of the surface (design.md §5). On by default for built forms. */
  grade?: boolean
  emissive?: string
  emissiveIntensity?: number
  /** What it's made of; worked out from the colour when not given (see surfaceFor). */
  surface?: Surface
}

const cache = new Map<string, THREE.Material>()

// What each palette colour is made of. Anything else is painted render (built forms) or a smooth finish.
const MADE_OF = new Map<string, Surface>([
  [C.PALACE_GRANITE, 'stone'],
  [C.PALACE_GRANITE_DARK, 'stone'],
  [C.SANDSTONE, 'stone'],
  [C.KOTA, 'stone'],
  [C.ROOF_TILE, 'clay'],
  [C.TERRACOTTA, 'clay'],
  [C.WOOD, 'wood'],
  [C.TRUNK, 'wood'],
  [C.SANDAL, 'wood'],
  ['#4B3A2A', 'wood'],
  ['#B98F5A', 'wood'],
  ['#B8844A', 'wood'],
  [C.CONCRETE_AGED, 'concrete'],
  [C.CONCRETE_WARM, 'concrete'],
  [C.PAVER, 'concrete'],
  ['#BDB2A0', 'concrete'],
  ['#CFC6B4', 'concrete'],
  ['#C9B79A', 'concrete'],
  ['#B9AD8A', 'concrete'],
  [C.GRILLE, 'metal'],
  [C.PALACE_GOLD, 'smooth'],
  [C.SILK_GOLD, 'smooth'],
  [C.PALACE_DOME, 'smooth'],
  [C.TANK, 'smooth'],
  [C.STEEL, 'smooth'],
])

export function surfaceFor(color: string, o: MatOpts = {}): Surface {
  if (o.surface) return o.surface
  const known = MADE_OF.get(color.toUpperCase()) ?? MADE_OF.get(color)
  if (known) return known
  if ((o.metal ?? 0) >= 0.2) return 'metal'
  return (o.grade ?? true) ? 'plaster' : 'smooth'
}

export function mat(color: string, o: MatOpts = {}): THREE.MeshStandardMaterial {
  const { rough = 0.85, metal = 0, grade = true } = o
  const surface = surfaceFor(color, o)
  const key = `${color}|${rough}|${metal}|${grade}|${o.emissive ?? ''}|${o.emissiveIntensity ?? ''}|${surface}`
  let m = cache.get(key) as THREE.MeshStandardMaterial | undefined
  if (m) return m
  m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal })
  if (o.emissive) {
    m.emissive.set(o.emissive)
    m.emissiveIntensity = o.emissiveIntensity ?? 1
  }
  applySurface(m, { grade, kind: surface })
  cache.set(key, m)
  return m
}

/** Street weathering + a painted-render surface, for materials made outside mat() (textured far facades). */
export function applyGroundGrade(m: THREE.Material) {
  applySurface(m, { grade: true, kind: 'plaster' })
}

let glass: THREE.MeshStandardMaterial | null = null
/** Window glass with a room behind it (scene/windows.ts): reflects the sky, dim inside by day, dark at night. */
export function glassMat() {
  if (glass) return glass
  glass = new THREE.MeshStandardMaterial({ color: C.GLASS, roughness: 0.06, metalness: 0, envMapIntensity: 2 })
  applyInterior(glass, 'off', lights)
  return glass
}

// NIGHT LIGHTS (design.md §7.3: at night only real light sources emit). One shared value, 0 by day,
// 1 once it's dark (lightsOn in daylight.ts), set by Lighting from the city's clock; every lit window
// and lamp reads it.
export const lights = { value: 0 }

/** Lit rooms behind the glass: warm bulbs, or the white tube lights half of Mysuru still uses. */
export type Room = 'warm' | 'tube'
const ROOM: Record<Room, THREE.Color> = {
  warm: new THREE.Color('#FFC27A').multiplyScalar(1.15),
  tube: new THREE.Color('#E4EEF0').multiplyScalar(0.95),
}

/** A window with a lit room behind it: dark glass by day, glowing after dusk. Survives StaticMerge. */
export function applyRoomLight(m: THREE.Material, room: Room) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uLights = lights
    shader.uniforms.uRoom = { value: ROOM[room] }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLights;\nuniform vec3 uRoom;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uRoom * uLights;')
  }
  m.customProgramCacheKey = () => `room-${room}`
}

const rooms = new Map<Room, THREE.MeshStandardMaterial>()
/** Glass with a room behind it that lights up at night (a warm bulb or a white tube light). */
export function roomGlassMat(room: Room) {
  let m = rooms.get(room)
  if (!m) {
    m = glassMat().clone()
    applyInterior(m, room, lights)
    rooms.set(room, m)
  }
  return m
}

/** A merged material's special shader: weathered surfaces, an opening lit at night, or a window with its room. */
export type MergeKind = SurfaceKind | Room | `win-${WindowRoom}`

/** Which special shader a material carries, so StaticMerge can give the merged copy the same one. */
export function surfaceKind(m: THREE.Material): MergeKind | null {
  const k = m.customProgramCacheKey()
  const w = windowRoomOf(m)
  if (w) return `win-${w}`
  return k === 'room-warm' ? 'warm' : k === 'room-tube' ? 'tube' : surfaceKindOf(m)
}

/** The merged copy's shader: surfaces read what each piece is made of from a baked `surf` attribute. */
export function applySurfaceKind(m: THREE.Material, kind: MergeKind | null) {
  if (kind === 'painted' || kind === 'detail') applySurface(m, { grade: kind === 'painted', attr: true })
  else if (kind === 'win-off' || kind === 'win-warm' || kind === 'win-tube') applyInterior(m, kind.slice(4) as WindowRoom, lights)
  else if (kind) applyRoomLight(m, kind)
}

let lamp: THREE.MeshStandardMaterial | null = null
/** A warm bulb (shops, stalls, gate lamps): pale enamel by day, glowing at night (it blooms, and lights its corner). */
export function lampMat() {
  return (lamp ??= new THREE.MeshStandardMaterial({ color: '#E9E4DA', roughness: 0.5, emissive: '#FFD9A0', emissiveIntensity: 0 }))
}

let sodium: THREE.MeshStandardMaterial | null = null
/** A street-light head: the orange of the sodium lamps on Mysuru's main roads. */
export function sodiumMat() {
  return (sodium ??= new THREE.MeshStandardMaterial({ color: '#E9E4DA', roughness: 0.5, emissive: '#FFB061', emissiveIntensity: 0 }))
}

/** A shop board or name board: painted by day, lit from behind (or by its tube light) after dark. */
export function signMat(map: THREE.Texture, rough = 0.8) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: rough, emissive: '#FFFFFF', emissiveMap: map })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uLights = lights
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLights;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= uLights * 0.42;')
  }
  m.customProgramCacheKey = () => 'sign-glow'
  return m
}

let leaf: THREE.MeshStandardMaterial | null = null
export function leafMat() {
  return (leaf ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }))
}

const texCache = new Map<string, THREE.Material>()

/** What a textured ground is: decides the wear the ground shader adds. */
export type Ground = 'asphalt' | 'paver' | 'grass' | 'kerb' | 'plain'

/** Where the kerbs are (white on the footpath, fading over a few metres into the road): dust gathers there. */
export type KerbMask = { tex: THREE.Texture; box: THREE.Vector4 }

const GROUND_FRAG = /* glsl */ `
{
  vec3 gp = vGroundPos;
  vec2 wp = gp.xz;
  float fp = max( length( fwidth( gp ) ), 1e-5 );
  float near = uSurfDetail * ( 1.0 - smoothstep( 0.02, 0.06, fp ) );
  float vnear = uSurfDetail * ( 1.0 - smoothstep( 0.006, 0.02, fp ) );
  vec3 col = diffuseColor.rgb;
  // slow variation, so a tiling texture never lines up into a pattern
  col *= 1.0 + ( sNoise( wp / 17.0 ) - 0.5 ) * 0.08 + ( sNoise( wp / 6.3 + 11.0 ) - 0.5 ) * 0.04;
#if GROUND_KIND == 1
  // ASPHALT: light and dark stones in it
  col *= 1.0 + ( sNoise( wp * 38.0 ) - 0.5 ) * 0.14 * near + ( sNoise( wp * 97.0 ) - 0.5 ) * 0.12 * vnear;
  groundH += sNoise( wp * 38.0 ) * 0.0015 * near;
  // cracks, on some stretches
  float cm = smoothstep( 0.55, 0.8, sNoise( wp * 0.07 + 4.0 ) );
  float cr = abs( sNoise( wp * 0.9 ) - 0.5 ) + abs( sNoise( wp * 2.7 + 9.0 ) - 0.5 ) * 0.4;
  float crack = ( 1.0 - smoothstep( 0.008, 0.008 + fp * 2.0, cr ) ) * cm * near;
  col *= 1.0 - 0.45 * crack;
  groundH -= crack * 0.003;
  // squares of newer, blacker tar where the road was dug up
  vec2 cell = floor( wp / 7.0 );
  vec2 pc = ( cell + 0.3 + 0.4 * vec2( sHash( cell + 3.1 ), sHash( cell + 7.7 ) ) ) * 7.0;
  vec2 ph = vec2( 0.7, 0.5 ) + vec2( sHash( cell + 1.3 ), sHash( cell + 5.9 ) ) * 1.5;
  vec2 dd = abs( wp - pc ) - ph;
  float inPatch = step( sHash( cell ), 0.2 ) * ( 1.0 - smoothstep( - 0.02, 0.02, max( dd.x, dd.y ) ) );
  col = mix( col, col * 0.8, inPatch );
  groundRough -= inPatch * 0.08;
  groundH += inPatch * 0.004;
  #ifdef GROUND_KERB
    // sandy dust along the kerbs; oil and polished tyre lanes down the middle
    float k = texture2D( uKerb, ( wp - uKerbBox.xy ) / uKerbBox.zw ).r;
    float dust = smoothstep( 0.12, 0.8, k ) * ( 0.55 + 0.45 * sNoise( wp * 0.45 ) );
    col = mix( col, vec3( 0.2, 0.17, 0.13 ), dust * 0.42 );
    groundRough += dust * 0.05;
    float lane = 1.0 - smoothstep( 0.04, 0.3, k );
    float oil = smoothstep( 0.6, 0.82, sNoise( wp * 0.9 + 21.0 ) * 0.7 + sNoise( wp * 3.1 ) * 0.3 ) * lane;
    col *= 1.0 - oil * 0.2;
    groundRough -= oil * 0.25 + lane * 0.1;
  #endif
#elif GROUND_KIND == 2
  // PAVERS: grit, grime and a few dark stains
  col *= 1.0 + ( sNoise( wp * 30.0 ) - 0.5 ) * 0.12 * near;
  float st = smoothstep( 0.62, 0.85, sNoise( wp * 0.6 + 2.0 ) * 0.7 + sNoise( wp * 2.3 ) * 0.3 );
  col *= 1.0 - st * 0.2;
  groundH += sNoise( wp * 30.0 ) * 0.001 * near;
#elif GROUND_KIND == 3
  // GRASS: tufts, and patches the sun has dried yellow
  float dry = smoothstep( 0.5, 0.8, sNoise( wp * 0.12 + 5.0 ) * 0.7 + sNoise( wp * 0.6 ) * 0.3 );
  col = mix( col, col * vec3( 1.25, 1.05, 0.62 ), dry * 0.55 );
  float tuft = sNoise( wp * 7.0 ) * 0.6 + sNoise( wp * 23.0 ) * 0.4;
  col *= 1.0 + ( tuft - 0.5 ) * 0.22 * near;
  groundH += tuft * 0.004 * near;
#elif GROUND_KIND == 4
  // KERB: the paint faded and chipped, dirt at its foot
  float run = gp.x + gp.z;
  float worn = smoothstep( 0.45, 0.8, sNoise( vec2( run * 0.8, 0.0 ) ) * 0.6 + sNoise( vec2( run * 5.0, gp.y * 30.0 ) ) * 0.4 );
  vec3 grey = vec3( dot( col, vec3( 0.3, 0.59, 0.11 ) ) );
  col = mix( col, mix( grey, vec3( 0.12, 0.11, 0.1 ), 0.5 ), worn * 0.6 );
  col *= mix( 0.65, 1.0, smoothstep( 0.0, 0.12, gp.y ) );
#endif
  diffuseColor.rgb = col;
}`

/** Ground wear in world space (so it's continuous across tiles and pieces), on top of a tiling texture. */
function applyGroundDetail(m: THREE.Material, ground: Ground, kerb?: KerbMask) {
  const kind = { plain: 0, asphalt: 1, paver: 2, grass: 3, kerb: 4 }[ground]
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uSurfDetail = SURF_DETAIL
    if (kerb) {
      shader.uniforms.uKerb = { value: kerb.tex }
      shader.uniforms.uKerbBox = { value: kerb.box }
    }
    const defs = `#define GROUND_KIND ${kind}\n${kerb ? '#define GROUND_KERB\n' : ''}`
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGroundPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvGroundPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;')
    shader.fragmentShader =
      defs +
      shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\nvarying vec3 vGroundPos;\nuniform float uSurfDetail;\n${kerb ? 'uniform sampler2D uKerb;\nuniform vec4 uKerbBox;\n' : ''}${SURF_NOISE}\n${SURF_BUMP}\nfloat groundH = 0.0;\nfloat groundRough = 0.0;`,
        )
        .replace('#include <map_fragment>', `#include <map_fragment>\n${GROUND_FRAG}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor + groundRough, 0.04, 1.0 );')
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\nnormal = surfBump( - vViewPosition, normal, vec2( dFdx( groundH ), dFdy( groundH ) ), faceDirection );',
        )
  }
  m.customProgramCacheKey = () => `ground-${kind}${kerb ? '-k' : ''}`
}

const groundOf = (key: string): Ground =>
  /asphalt/.test(key) ? 'asphalt' : /paver|summit/.test(key) ? 'paver' : /grass|lawn|median/.test(key) ? 'grass' : 'plain'

export function texMat(
  key: string,
  make: () => THREE.Texture,
  o: { rough?: number; grade?: boolean; metal?: number; vary?: boolean; ground?: Ground; kerb?: KerbMask } = {},
) {
  let m = texCache.get(key) as THREE.MeshStandardMaterial | undefined
  if (m) return m
  m = new THREE.MeshStandardMaterial({ map: make(), roughness: o.rough ?? 0.85, metalness: o.metal ?? 0 })
  const ground = o.ground ?? (o.vary ? 'asphalt' : groundOf(key))
  if (o.grade) applyGroundGrade(m)
  else if (ground !== 'plain' || o.vary) applyGroundDetail(m, ground, o.kerb)
  texCache.set(key, m)
  return m
}

const farCache = new Map<string, THREE.MeshStandardMaterial>()
/** A distant block's painted face (textures.ts farFacade), weathered, with about half its rooms lit after dark. */
export function farFacadeMat(wall: string, w: number, h: number, maps: { map: THREE.Texture; glow: THREE.Texture }) {
  const key = `${wall}|${w}|${h}`
  let m = farCache.get(key)
  if (m) return m
  const rep = (t: THREE.Texture) => {
    const c = t.clone()
    c.repeat.set(w / 12, h / 6.4)
    c.needsUpdate = true
    return c
  }
  m = new THREE.MeshStandardMaterial({ map: rep(maps.map), emissiveMap: rep(maps.glow), emissive: '#FFFFFF', roughness: 0.9 })
  applySurface(m, {
    grade: true,
    kind: 'plaster',
    key: 'far',
    also: (shader) => {
      shader.uniforms.uLights = lights
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uLights;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= uLights * 0.9;')
    },
  })
  farCache.set(key, m)
  return m
}

/** A one-off textured ground material (the kerb sides) with the same wear. */
export function groundMat(map: THREE.Texture, ground: Ground, rough = 0.85) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: rough })
  applyGroundDetail(m, ground)
  return m
}
