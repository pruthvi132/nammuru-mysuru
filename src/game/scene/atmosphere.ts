import * as THREE from 'three'
import { isTouch } from '../device'

// THE AIR AND THE STREET LAMPS, for every material in the city at once.
//
// Two of three.js's own shader pieces are rewritten here, once, before anything compiles, so every lit or fogged
// material (buildings, people, trees, signs, the road) picks them up without being touched one by one:
//
//  • Haze. The old fog was a flat fade from 85 m to 430 m. Now it is air: a thin haze that thickens with distance and
//    is densest near the ground (a city's dust and smoke sit low, so the palace domes rise out of it), glowing warm
//    toward the sun. At golden hour that glow is what makes the streets look backlit. Far away it still fades into the
//    sky exactly as before, so the edge of the world never shows.
//  • Street lamps. At night the nearest lamps really light what's around them: the road, the walls, the trees and the
//    people walking under them, through the same lighting maths as the sun (no extra passes, nothing by day).
//
// The values live in plain Float32Arrays: three.js copies every material's uniforms (vectors and arrays of vectors
// included), but a typed array is handed on by reference, so changing these reaches every material in the next frame.

/** How many lamps light the street at once (the nearest ones). A compile-time loop size: fewer on phones. */
export const LAMP_SLOTS = isTouch ? 10 : 16

/** vec4 × 3: sun direction (world, normalised) + haze density · sun glow colour + glow strength · height falloff, ground height */
export const haze = new Float32Array([0, 1, 0, 0.0022, 1, 0.9, 0.7, 0.4, 0.045, 0, 0, 0])

/** vec4 per slot: lamp position (world) + reach in metres (0 = off). */
export const lampPos = new Float32Array(LAMP_SLOTS * 4)
/** vec3 per slot: the lamp's colour × brightness. */
export const lampCol = new Float32Array(LAMP_SLOTS * 3)

const MARK = '/* nm-atmosphere */'

const FOG_PARS_VERTEX = /* glsl */ `${MARK}
#ifdef USE_FOG
  varying float vFogDepth;
  varying vec3 vFogView;
#endif`

const FOG_VERTEX = /* glsl */ `
#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vFogView = mvPosition.xyz;
#endif`

const FOG_PARS_FRAGMENT = /* glsl */ `
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vFogView;
  uniform vec4 cityHaze[ 3 ];
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif`

const FOG_FRAGMENT = /* glsl */ `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
  #else
    // the ray from the eye to this point, in the world
    vec3 hzRay = ( vec4( vFogView, 0.0 ) * viewMatrix ).xyz;
    float hzDist = length( hzRay );
    vec3 hzDir = hzRay / max( hzDist, 1e-4 );
    // haze is densest at street level and thins with height: integrate exp(-k·h) along the ray
    float hzK = cityHaze[ 2 ].x;
    float hzEye = max( cameraPosition.y - cityHaze[ 2 ].y, 0.0 );
    float hzRise = hzRay.y * hzK;
    float hzAlong = abs( hzRise ) > 1e-3 ? ( 1.0 - exp( - hzRise ) ) / hzRise : 1.0;
    float hzAmount = 1.0 - exp( - cityHaze[ 0 ].w * hzDist * exp( - hzK * hzEye ) * hzAlong );
    float fogFactor = clamp( max( hzAmount, smoothstep( fogNear, fogFar, vFogDepth ) ), 0.0, 1.0 );
    // lit from behind by the sun: warm toward it, the plain haze colour away from it
    float hzSun = max( dot( hzDir, cityHaze[ 0 ].xyz ), 0.0 );
    vec3 hzColor = fogColor + cityHaze[ 1 ].rgb * cityHaze[ 1 ].w * ( pow( hzSun, 6.0 ) * 0.8 + pow( hzSun, 40.0 ) * 0.6 );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, hzColor, fogFactor );
  #endif
#endif`

const LAMP_PARS = /* glsl */ `
uniform vec4 cityLampPos[ ${LAMP_SLOTS} ];
uniform vec3 cityLampCol[ ${LAMP_SLOTS} ];`

const LAMP_LIGHT = /* glsl */ `
#if defined( RE_Direct )
  // street lamps (the nearest ones), lit like any other light: the slot list is empty by day
  if ( cityLampPos[ 0 ].w > 0.0 ) {
    vec3 lampFrag = cameraPosition + ( vec4( geometryPosition, 0.0 ) * viewMatrix ).xyz;
    for ( int i = 0; i < ${LAMP_SLOTS}; i ++ ) {
      vec4 lp = cityLampPos[ i ];
      vec3 toLamp = lp.xyz - lampFrag;
      float d2 = dot( toLamp, toLamp );
      float r2 = lp.w * lp.w;
      if ( d2 < r2 ) {
        float fall = 1.0 - d2 / r2;
        // street-light heads throw their light down and out, not sideways into the wall beside them
        float down = toLamp.y * inversesqrt( d2 + 1e-4 );
        fall *= 0.18 + 0.82 * smoothstep( 0.05, 0.7, down );
        IncidentLight lampLight;
        lampLight.direction = normalize( ( viewMatrix * vec4( toLamp, 0.0 ) ).xyz );
        lampLight.color = cityLampCol[ i ] * ( fall * fall / ( 1.0 + 0.05 * d2 ) );
        lampLight.visible = true;
        RE_Direct( lampLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
      }
    }
  }
#endif`

/** Rewrites the fog and light chunks and hands every built-in material the shared values. Safe to call twice. */
export function installAtmosphere() {
  const SC = THREE.ShaderChunk as unknown as Record<string, string>
  if (SC.fog_pars_vertex.includes(MARK)) return
  SC.fog_pars_vertex = FOG_PARS_VERTEX
  SC.fog_vertex = FOG_VERTEX
  SC.fog_pars_fragment = FOG_PARS_FRAGMENT
  SC.fog_fragment = FOG_FRAGMENT
  SC.lights_pars_begin = `${SC.lights_pars_begin}\n${LAMP_PARS}\n`
  SC.lights_fragment_end = `${LAMP_LIGHT}\n${SC.lights_fragment_end}`
  for (const lib of Object.values(THREE.ShaderLib)) {
    const u = lib.uniforms as Record<string, THREE.IUniform>
    if ('fogColor' in u) u.cityHaze = { value: haze }
    if ('directionalLights' in u) {
      u.cityLampPos = { value: lampPos }
      u.cityLampCol = { value: lampCol }
    }
  }
}

installAtmosphere()
