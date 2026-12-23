import * as THREE from 'three'

// WINDOWS WITH ROOMS BEHIND THEM. A flat pane of glass, but looking through it you see a room with depth: back wall,
// side walls, floor and ceiling, a cupboard or a door, all moving with parallax as you walk past ("interior mapping").
// Each room is sized from the window it sits behind (read from how the pane's uv runs across the world, so it works
// after StaticMerge bakes everything together) and picks its own paint, depth and furniture from where it is.
// By day the room is dim, lit by the window; after dark lit rooms glow under a ceiling light (warm bulb or white tube)
// and the rest go dark. The glass itself reflects the sky, more at a glancing angle (Fresnel), like real glass.

/** Night factor shared with the lamps and lit windows (materials.ts `lights`). */
export type WindowRoom = 'off' | 'warm' | 'tube'

const ROOM_LIGHT: Record<WindowRoom, THREE.Color> = {
  off: new THREE.Color(0, 0, 0),
  warm: new THREE.Color('#FFC27A').multiplyScalar(1.15),
  tube: new THREE.Color('#E4EEF0').multiplyScalar(0.95),
}

const VERT_PARS = /* glsl */ `
varying vec3 vWinPos;
varying vec3 vWinN;
varying vec2 vWinUv;`

const VERT_MAIN = /* glsl */ `
vWinPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
vWinN = normalize( mat3( modelMatrix ) * objectNormal );
vWinUv = uv;`

const FRAG_PARS = /* glsl */ `
varying vec3 vWinPos;
varying vec3 vWinN;
varying vec2 vWinUv;
uniform float uLights;
uniform vec3 uRoomLight;
float winHash( vec3 p ) {
  p = fract( p * 0.1031 );
  p += dot( p, p.zyx + 31.32 );
  return fract( ( p.x + p.y ) * p.z );
}`

// dark, slightly dusty glass: the room and the reflections carry it
const FRAG_COLOR = /* glsl */ `
diffuseColor.rgb *= 0.12;`

const FRAG_ROOM = /* glsl */ `
{
  vec3 wn = normalize( vWinN );
  // screen-space derivatives first, outside any branch (they're undefined inside one)
  vec3 dpx = dFdx( vWinPos );
  vec3 dpy = dFdy( vWinPos );
  vec2 du = vec2( dFdx( vWinUv.x ), dFdy( vWinUv.x ) );
  vec2 dv = vec2( dFdx( vWinUv.y ), dFdy( vWinUv.y ) );
  if ( abs( wn.y ) < 0.6 ) {
    vec3 wt = normalize( vec3( - wn.z, 0.0, wn.x ) );
    vec3 V = normalize( vWinPos - cameraPosition );
    // the pane's size in metres, from how its uv changes across the screen (and which way u runs)
    vec2 alongT = vec2( dot( dpx, wt ), dot( dpy, wt ) );
    vec2 alongY = vec2( dpx.y, dpy.y );
    float winW = clamp( length( alongT ) / max( length( du ), 1e-6 ), 0.4, 8.0 );
    float winH = clamp( length( alongY ) / max( length( dv ), 1e-6 ), 0.4, 6.0 );
    float su = dot( alongT, du ) < 0.0 ? -1.0 : 1.0;
    float sv = dot( alongY, dv ) < 0.0 ? -1.0 : 1.0;
    float x = ( vWinUv.x - 0.5 ) * winW * su;
    float y = ( vWinUv.y - 0.5 ) * winH * sv;
    // one room per window, its look decided by where it is
    vec3 centre = vWinPos - wt * x - vec3( 0.0, y, 0.0 );
    float seed = winHash( floor( centre * 2.0 ) + 0.37 );
    float seed2 = winHash( floor( centre * 2.0 ) + 9.11 );
    float RW = max( winW + 1.8, 3.0 );
    float RD = 3.0 + seed * 2.2;
    float floorY = - min( 1.6, winH * 0.5 + 0.75 );
    float ceilY = floorY + 2.9;
    vec3 ro = vec3( x, y, 0.0 );
    vec3 rd = vec3( dot( V, wt ), V.y, - dot( V, wn ) );
    rd.z = max( rd.z, 0.02 );
    rd.x = abs( rd.x ) < 1e-4 ? 1e-4 : rd.x;
    rd.y = abs( rd.y ) < 1e-4 ? 1e-4 : rd.y;
    // the opening goes through a wall a hand's width thick: looking in at an angle, you first see its plastered
    // sides (the reveal), and the room starts behind it
    float REV = 0.2;
    vec2 opening = vec2( winW, winH ) * 0.5;
    vec2 tSide = ( sign( rd.xy ) * opening - ro.xy ) / rd.xy;
    float tWall = min( tSide.x, tSide.y );
    bool reveal = tWall < REV / rd.z;
    vec3 lo = vec3( - RW * 0.5, floorY, 0.0 );
    vec3 hi = vec3( RW * 0.5, ceilY, RD );
    vec3 tm = ( mix( lo, hi, step( 0.0, rd ) ) - ro ) / rd;
    float th = min( min( tm.x, tm.y ), tm.z );
    vec3 h = ro + rd * th;

    // paint: cream, pale blue, mint, pink, white
    vec3 paint = seed2 < 0.2 ? vec3( 0.78, 0.72, 0.6 ) : seed2 < 0.4 ? vec3( 0.55, 0.66, 0.74 ) : seed2 < 0.6 ? vec3( 0.6, 0.73, 0.62 ) : seed2 < 0.75 ? vec3( 0.8, 0.62, 0.62 ) : vec3( 0.82, 0.8, 0.76 );
    vec3 col;
    if ( th == tm.z ) {
      col = paint;
      // a steel almirah or a wooden door against the back wall, and a calendar
      float cx = ( seed - 0.5 ) * ( RW - 1.4 );
      if ( abs( h.x - cx ) < 0.5 && h.y < floorY + 1.95 ) {
        col = seed2 > 0.5 ? vec3( 0.42, 0.44, 0.47 ) : vec3( 0.3, 0.19, 0.12 );
        col *= 0.85 + 0.15 * step( 0.02, abs( h.x - cx ) );
      }
      vec2 cal = vec2( h.x - cx - 1.0, h.y - floorY - 1.75 );
      if ( abs( cal.x ) < 0.17 && abs( cal.y ) < 0.24 ) col = vec3( 0.86, 0.82, 0.74 ) * ( cal.y > 0.08 ? vec3( 1.0, 0.55, 0.45 ) : vec3( 1.0 ) );
    } else if ( th == tm.y ) {
      if ( rd.y < 0.0 ) {
        // floor: polished tiles
        vec2 g = fract( h.xz / 0.6 );
        col = vec3( 0.52, 0.5, 0.47 ) * ( 0.9 + 0.1 * step( 0.04, min( g.x, g.y ) ) );
      } else col = vec3( 0.86, 0.85, 0.82 );
    } else {
      col = paint * 0.88;
    }

    // daylight from the window, fading toward the back; after dark, the room's own ceiling light
    float night = clamp( uLights, 0.0, 1.0 );
    float fromWindow = 0.35 + 0.65 * ( 1.0 - h.z / RD );
    vec3 lightIn = vec3( 0.17, 0.165, 0.155 ) * fromWindow * ( 1.0 - night );
    vec3 lamp = vec3( 0.0, ceilY - 0.08, RD * 0.45 );
    float ld = length( h - lamp );
    lightIn += uRoomLight * night * ( 0.3 + 1.5 / ( 1.0 + ld * ld * 0.35 ) );
    // a curtain drawn partway in some rooms, just behind the glass
    float curtainX = ( seed2 - 0.5 ) * winW;
    float tc = 0.12 / rd.z;
    vec3 hc = ro + rd * tc;
    bool curtainHit = seed > 0.55 && hc.x > curtainX && abs( hc.y ) < winH * 0.5;
    if ( curtainHit ) {
      vec3 cloth = seed2 < 0.33 ? vec3( 0.55, 0.16, 0.18 ) : seed2 < 0.66 ? vec3( 0.85, 0.72, 0.42 ) : vec3( 0.6, 0.7, 0.8 );
      col = cloth * ( 0.85 + 0.15 * sin( hc.x * 40.0 ) );
      lightIn = vec3( 0.2 ) * ( 1.0 - night ) + uRoomLight * night * 0.9;
    }
    if ( reveal && !( curtainHit && tc < tWall ) ) {
      // plaster, darker deeper in and on the side the light doesn't reach
      vec3 rh = ro + rd * tWall;
      float side = tSide.x < tSide.y ? 0.85 + 0.15 * sign( rd.x ) : 0.7 + 0.3 * step( 0.0, rd.y );
      col = vec3( 0.78, 0.75, 0.69 ) * side;
      lightIn = vec3( 0.55, 0.53, 0.5 ) * ( 1.0 - rh.z / REV * 0.6 ) * ( 1.0 - night * 0.92 ) + uRoomLight * night * 0.25;
    }
    // what gets through the glass: less at a glancing angle, where the reflection takes over
    float cosV = clamp( dot( - V, wn ), 0.0, 1.0 );
    float fres = 0.04 + 0.96 * pow( 1.0 - cosV, 5.0 );
    totalEmissiveRadiance += col * lightIn * ( 1.0 - fres );
  }
}`

/** A window pane with a room behind it, dark or lit after dusk. `lights` is the shared night value. */
export function applyInterior(m: THREE.Material, room: WindowRoom, lights: { value: number }) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uLights = lights
    shader.uniforms.uRoomLight = { value: ROOM_LIGHT[room] }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${VERT_MAIN}`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAG_COLOR}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${FRAG_ROOM}`)
  }
  m.customProgramCacheKey = () => `win-${room}`
}

export function windowRoomOf(m: THREE.Material): WindowRoom | null {
  const k = m.customProgramCacheKey()
  return k === 'win-off' ? 'off' : k === 'win-warm' ? 'warm' : k === 'win-tube' ? 'tube' : null
}
