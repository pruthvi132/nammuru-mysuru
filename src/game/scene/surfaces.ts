import * as THREE from 'three'

// WEATHERED SURFACES. Every wall, stone, roof, door and grille in the city is a flat colour on a simple shape; this
// shader gives each the surface it's made of, worked out from where the pixel is in the world (so it survives
// StaticMerge baking thousands of pieces together, and needs no textures to download):
//
//   plaster   sand grain, trowel ripples, patches of newer paint, hairline cracks
//   stone     granite courses or paving slabs, each block its own shade, speckled, mortar joints
//   clay      Mangalore tile rows on pitched roofs (with monsoon-black lichen), square tiles on flat ones
//   wood      grain
//   concrete  grit, pits and shuttering lines
//   metal     painted steel chipping to rust, lower down most
//   smooth    enamel, plastic, gilt: barely any texture
//
// Built forms ("graded") also get what years of weather do to an Indian street: dark at the foot, a ragged band of
// monsoon splash-back, black rain streaks on some walls. Small relief (joints, tile steps, grain, cracks) bends the
// lighting too, so a low sun rakes across it. Fine detail fades out where a pixel covers more than it, so nothing
// shimmers in the distance; slow phones ("lite") skip it entirely (SURF_DETAIL).

export type Surface = 'plaster' | 'stone' | 'clay' | 'wood' | 'concrete' | 'metal' | 'smooth'
export const SURFACE_ID: Record<Surface, number> = { plaster: 0, stone: 1, clay: 2, wood: 3, concrete: 4, metal: 5, smooth: 6 }

/** 1 = full surface detail, 0 = none (lite quality). One shared value for every material. */
export const SURF_DETAIL = { value: 1 }

export const SURF_NOISE = /* glsl */ `
float sHash( vec2 p ) {
  vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
  p3 += dot( p3, p3.yzx + 33.33 );
  return fract( ( p3.x + p3.y ) * p3.z );
}
float sNoise( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  vec2 u = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( sHash( i ), sHash( i + vec2( 1.0, 0.0 ) ), u.x ), mix( sHash( i + vec2( 0.0, 1.0 ) ), sHash( i + vec2( 1.0, 1.0 ) ), u.x ), u.y );
}`

/** Bump from a height field by its screen-space slope (Mikkelsen): the result is in world units, at any distance. */
export const SURF_BUMP = /* glsl */ `
vec3 surfBump( vec3 pos, vec3 nrm, vec2 dH, float face ) {
  vec3 sx = dFdx( pos );
  vec3 sy = dFdy( pos );
  vec3 r1 = cross( sy, nrm );
  vec3 r2 = cross( nrm, sx );
  float det = dot( sx, r1 ) * face;
  vec3 grad = sign( det ) * ( dH.x * r1 + dH.y * r2 );
  return normalize( abs( det ) * nrm - grad );
}`

const VERT_PARS = /* glsl */ `
varying vec3 vPaintPos;
varying vec3 vPaintN;
varying vec2 vSurf;
#ifdef SURF_ATTR
  attribute vec2 surf;
#else
  uniform float uSurf;
#endif`

const VERT_MAIN = /* glsl */ `
#ifdef USE_INSTANCING
  vPaintPos = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;
  vPaintN = normalize( mat3( modelMatrix ) * mat3( instanceMatrix ) * objectNormal );
#else
  vPaintPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
  vPaintN = normalize( mat3( modelMatrix ) * objectNormal );
#endif
#ifdef SURF_ATTR
  vSurf = surf;
#else
  vSurf = vec2( uSurf, 0.0 );
#endif`

const FRAG_PARS = /* glsl */ `
varying vec3 vPaintPos;
varying vec3 vPaintN;
varying vec2 vSurf;
uniform float uSurfDetail;
${SURF_NOISE}
${SURF_BUMP}`

const FRAG_COLOR = /* glsl */ `
float surfH = 0.0;
float surfRough = 0.0;
float surfRust = 0.0;
{
  vec3 P = vPaintPos;
  vec3 n = normalize( vPaintN );
  vec3 an = abs( n );
  float kind = floor( vSurf.x + 0.5 );
  float vert = 1.0 - smoothstep( 0.3, 0.6, an.y );
  // a 2D frame on the surface: across the ground, or along a wall and up it
  vec2 suv = an.y > 0.7 ? P.xz : ( an.x > an.z ? P.zy : P.xy );
  float fp = max( length( fwidth( P ) ), 1e-5 );
  float near = uSurfDetail * ( 1.0 - smoothstep( 0.02, 0.06, fp ) );
  float vnear = uSurfDetail * ( 1.0 - smoothstep( 0.006, 0.02, fp ) );
  vec3 col = diffuseColor.rgb;

  // no two walls alike: slow blotches of fading and touch-ups
  col *= 0.93 + 0.1 * sNoise( suv * 0.16 + n.xz * 5.0 ) + 0.04 * sNoise( suv * 0.7 + 13.0 );

#ifdef PAINT_GRADE
  float porous = kind < 2.5 || ( kind > 3.5 && kind < 4.5 ) ? 1.0 : 0.0;
  // years of sun: every painted colour a little faded toward a dusty warm grey
  col = mix( col, vec3( dot( col, vec3( 0.3, 0.59, 0.11 ) ) ) * vec3( 1.02, 0.98, 0.92 ), 0.16 * porous );
  // darker at the foot, lighter up high
  col *= mix( 0.86, 1.03, smoothstep( 0.0, 4.5, P.y ) );
  // a ragged band of monsoon splash-back
  float sb = sNoise( vec2( suv.x * 1.3, 0.5 ) ) * 0.6 + sNoise( vec2( suv.x * 4.1, 2.5 ) ) * 0.4;
  float splash = ( 1.0 - smoothstep( 0.1, 0.55 + 0.5 * sb, P.y ) ) * vert;
  col = mix( col, col * vec3( 0.66, 0.6, 0.53 ), splash * 0.7 );
  surfRough += splash * 0.06;
  // rising damp on some walls: a darker band to a metre or so, with a pale salt line at its top
  float damp = uSurfDetail > 0.0 ? smoothstep( 0.45, 0.7, sNoise( vec2( suv.x * 0.18, 5.0 ) + n.xz * 2.0 ) ) * vert * porous : 0.0;
  float tide = 0.75 + 0.45 * sNoise( vec2( suv.x * 0.9, 1.5 ) );
  float below = 1.0 - smoothstep( tide - 0.04, tide, P.y );
  float salt = ( smoothstep( tide - 0.05, tide - 0.01, P.y ) - smoothstep( tide - 0.01, tide + 0.03, P.y ) );
  col = mix( col, col * vec3( 0.8, 0.77, 0.72 ), below * damp * 0.6 );
  col = mix( col, col * 1.08 + 0.02, salt * damp * 0.7 );
  // rain streaks: thin dark runs down from each ledge (the floor bands, every 3.2 m), fading as they go down;
  // a few walls are black with them, most only faintly
  float streaky = smoothstep( 0.35, 0.8, sNoise( suv * vec2( 0.06, 0.04 ) + n.xz * 3.0 + 19.0 ) );
  float ledge = fract( ( P.y - 0.15 ) / 3.2 );
  float run = ledge * ledge;
  float s1 = sNoise( vec2( suv.x * 6.5, suv.y * 0.35 ) );
  float s2 = sNoise( vec2( suv.x * 15.0 + 4.0, suv.y * 0.6 + 1.0 ) );
  float lines = smoothstep( 0.62, 0.9, s1 * 0.6 + s2 * 0.4 );
  float streak = lines * run * vert * ( 0.3 + 0.7 * streaky ) * porous;
  col = mix( col, col * vec3( 0.58, 0.6, 0.56 ), streak * 0.7 );
#endif

  // the surface itself, only where a pixel is small enough to show it (and not at all on slow phones)
  if ( uSurfDetail > 0.0 && fp < 0.09 ) {
    if ( kind < 0.5 ) {
      // PLASTER: sand grain and the trowel's soft ripples
      float g = sNoise( suv * 26.0 ) * 0.55 + sNoise( suv * 67.0 ) * 0.45;
      float tr = sNoise( suv * vec2( 2.2, 3.1 ) + 3.0 );
      col *= 1.0 + ( g - 0.5 ) * 0.1 * vnear + ( tr - 0.5 ) * 0.05 * near;
      surfH += g * 0.0012 * vnear + tr * 0.0025 * near;
      // patches where the paint has worn or been touched up: a soft change of shade, and here and there a flake
      // gone, showing grey render underneath with a thin shadow at its edge
      float pn = sNoise( suv * 0.6 + 41.0 ) * 0.7 + sNoise( suv * 2.6 + 7.0 ) * 0.3;
      col *= 1.0 + 0.06 * smoothstep( 0.55, 0.75, pn );
      float fl = sNoise( suv * 1.9 + 23.0 ) * 0.6 + sNoise( suv * 7.0 + 3.0 ) * 0.4;
      float flaky = smoothstep( 0.4, 0.7, sNoise( suv * 0.25 + 8.0 ) ) * near;
      float flake = smoothstep( 0.775, 0.79, fl ) * flaky;
      float flakeEdge = ( smoothstep( 0.76, 0.775, fl ) - smoothstep( 0.775, 0.79, fl ) ) * flaky;
      vec3 render = vec3( dot( col, vec3( 0.3, 0.59, 0.11 ) ) ) * vec3( 0.95, 0.93, 0.88 );
      col = mix( col, render, flake * 0.85 );
      col *= 1.0 - 0.12 * flakeEdge;
      surfH -= flake * 0.0008;
    } else if ( kind < 1.5 ) {
      // STONE: granite courses on walls, slabs underfoot
      vec2 cell;
      float joint;
      if ( an.y > 0.7 ) {
        vec2 q = suv / 0.6;
        cell = floor( q );
        vec2 f = fract( q ) * 0.6;
        joint = min( min( f.x, 0.6 - f.x ), min( f.y, 0.6 - f.y ) );
      } else {
        float row = floor( suv.y / 0.45 );
        float bl = 0.75 + 0.5 * sHash( vec2( row, 3.1 ) );
        float u = suv.x / bl + sHash( vec2( row, 9.7 ) );
        cell = vec2( floor( u ), row );
        float fu = fract( u ) * bl;
        float fv = fract( suv.y / 0.45 ) * 0.45;
        joint = min( min( fu, bl - fu ), min( fv, 0.45 - fv ) );
      }
      float jm = ( 1.0 - smoothstep( 0.006, 0.006 + fp * 1.5, joint ) ) * near;
      float tint = sHash( cell + 17.0 ) - 0.5;
      float speck = sNoise( suv * 55.0 ) * 0.6 + sNoise( suv * 140.0 ) * 0.4;
      col *= 1.0 + tint * 0.13 + ( speck - 0.5 ) * 0.14 * vnear;
      col = mix( col, col * 0.7, jm * 0.85 );
      surfH += - jm * 0.004 + speck * 0.0008 * vnear + tint * 0.002 * near;
      surfRough += jm * 0.08;
    } else if ( kind < 2.5 ) {
      if ( n.y > 0.2 && an.y < 0.96 ) {
        // CLAY, a pitched roof: rows of Mangalore tiles, each row lapping the one below
        vec2 hz = n.xz / max( length( n.xz ), 1e-4 );
        float along = P.y / max( length( n.xz ), 0.2 );
        float across = dot( P.xz, vec2( - hz.y, hz.x ) );
        float r = along / 0.34;
        float row = floor( r );
        float fr = fract( r );
        float c = across / 0.27 + 0.5 * mod( row, 2.0 );
        float fc = fract( c );
        float ridge = 0.5 + 0.5 * cos( fc * 12.566 );
        float tf = uSurfDetail * ( 1.0 - smoothstep( 0.03, 0.09, fp ) );
        float lap = 1.0 - smoothstep( 0.8, 1.0, fr );
        col *= mix( 1.0, ( 0.72 + 0.28 * lap ) * ( 0.93 + 0.07 * ridge ), tf );
        col *= 1.0 + ( sHash( vec2( row, floor( c ) ) ) - 0.5 ) * 0.18 * tf;
        float lic = smoothstep( 0.45, 0.85, sNoise( vec2( across * 0.45, along * 0.3 ) + 3.0 ) * 0.7 + sNoise( vec2( across, along ) * 2.0 ) * 0.3 );
        col = mix( col, col * vec3( 0.42, 0.4, 0.38 ), lic * 0.6 );
        surfH += ( ( 1.0 - fr ) * 0.014 + ridge * 0.004 ) * tf;
        surfRough += lic * 0.05;
      } else if ( an.y >= 0.96 ) {
        // a flat terrace: square clay tiles
        vec2 q = P.xz / 0.3;
        vec2 f = fract( q ) * 0.3;
        float joint = min( min( f.x, 0.3 - f.x ), min( f.y, 0.3 - f.y ) );
        float jm = ( 1.0 - smoothstep( 0.004, 0.004 + fp * 1.5, joint ) ) * near;
        col *= 1.0 + ( sHash( floor( q ) ) - 0.5 ) * 0.12 * near;
        col = mix( col, col * 0.72, jm );
        surfH -= jm * 0.003;
      } else {
        // clay walls and pots: rough and sandy
        float g = sNoise( suv * 22.0 ) * 0.6 + sNoise( suv * 55.0 ) * 0.4;
        col *= 1.0 + ( g - 0.5 ) * 0.14 * near;
        surfH += g * 0.0015 * vnear;
      }
    } else if ( kind < 3.5 ) {
      // WOOD: grain, running up doors and posts, along planks underfoot
      vec2 w = an.y > 0.7 ? ( an.x > an.z ? P.zx : P.xz ) : suv;
      float warp = sNoise( w * vec2( 1.5, 0.4 ) ) * 1.6;
      float grain = sNoise( vec2( w.x * 18.0 + warp, w.y * 0.9 ) );
      float fine = sNoise( vec2( w.x * 60.0, w.y * 2.0 ) );
      col *= 1.0 + ( grain - 0.5 ) * 0.24 * near + ( fine - 0.5 ) * 0.07 * vnear;
      surfH += grain * 0.0008 * near;
      surfRough += ( 1.0 - grain ) * 0.05;
    } else if ( kind < 4.5 ) {
      // CONCRETE: grit, pits, the lines of the shuttering boards
      float g = sNoise( suv * 16.0 ) * 0.5 + sNoise( suv * 41.0 ) * 0.5;
      float pits = smoothstep( 0.82, 0.9, sNoise( suv * 95.0 ) ) * vnear;
      col *= ( 1.0 + ( g - 0.5 ) * 0.12 * near ) * ( 1.0 - pits * 0.25 );
      float sh = abs( fract( P.y / 0.9 + 0.5 ) - 0.5 ) * 0.9;
      col *= 1.0 - ( 1.0 - smoothstep( 0.004, 0.004 + fp * 1.5, sh ) ) * 0.1 * near * vert;
      surfH += g * 0.0015 * near - pits * 0.001;
    } else if ( kind < 5.5 ) {
      // METAL: painted steel, chipped to rust where water sits
      float chip = sNoise( suv * 5.0 ) * 0.55 + sNoise( suv * 17.0 ) * 0.3 + sNoise( suv * 43.0 ) * 0.15;
      float low = 1.0 - smoothstep( 0.0, 1.8, P.y );
      float rust = smoothstep( 0.66, 0.74, chip + low * 0.12 + vSurf.y * 0.4 ) * near;
      vec3 rustCol = vec3( 0.28, 0.13, 0.06 ) * ( 0.8 + 0.4 * sNoise( suv * 30.0 ) );
      col = mix( col, rustCol, rust * 0.8 );
      surfRust = rust;
      surfRough += rust * 0.4;
      float scr = sNoise( vec2( suv.x * 90.0, suv.y * 4.0 ) );
      col *= 1.0 + ( scr - 0.5 ) * 0.08 * vnear;
      surfH += - rust * 0.0008 + scr * 0.0003 * vnear;
    } else {
      // SMOOTH: enamel, plastic, gilt
      col *= 1.0 + ( sNoise( suv * 30.0 ) - 0.5 ) * 0.04 * near;
    }
  }

  // worn bevels catch the light
  col = mix( col, col * 1.15 + 0.02, smoothstep( 0.06, 0.3, vSurf.y ) );
  diffuseColor.rgb = col;
}`

const FRAG_ROUGH = /* glsl */ `
roughnessFactor = clamp( roughnessFactor + surfRough, 0.04, 1.0 );`

const FRAG_METAL = /* glsl */ `
metalnessFactor *= 1.0 - surfRust;`

const FRAG_NORMAL = /* glsl */ `
normal = surfBump( - vViewPosition, normal, vec2( dFdx( surfH ), dFdy( surfH ) ), faceDirection );`

/**
 * Give a material its weathered surface. `kind` is the surface (uniform), or, with `attr`, read per vertex from a
 * baked `surf` attribute (StaticMerge: many surfaces in one draw). `grade` adds the street weathering.
 */
export function applySurface(
  m: THREE.Material,
  o: { grade: boolean; kind?: Surface; attr?: boolean; also?: (shader: THREE.WebGLProgramParametersWithUniforms) => void; key?: string },
) {
  const id = SURFACE_ID[o.kind ?? 'plaster']
  m.userData.surf = id
  m.onBeforeCompile = (shader) => {
    o.also?.(shader)
    shader.uniforms.uSurfDetail = SURF_DETAIL
    if (!o.attr) shader.uniforms.uSurf = { value: id }
    const defs = `${o.attr ? '#define SURF_ATTR\n' : ''}${o.grade ? '#define PAINT_GRADE\n' : ''}`
    shader.vertexShader =
      defs +
      shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
        .replace('#include <project_vertex>', `#include <project_vertex>\n${VERT_MAIN}`)
    shader.fragmentShader =
      defs +
      shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAG_COLOR}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${FRAG_ROUGH}`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${FRAG_METAL}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${FRAG_NORMAL}`)
  }
  m.customProgramCacheKey = () => `surf-${o.grade ? 'g' : 'd'}${o.attr ? '-a' : ''}${o.key ? `-${o.key}` : ''}`
}

/** 'painted' (built forms, weathered at the foot) or 'detail' (everything else made with mat()). */
export type SurfaceKind = 'painted' | 'detail'

export function surfaceKindOf(m: THREE.Material): SurfaceKind | null {
  const k = m.customProgramCacheKey()
  return k === 'surf-g' ? 'painted' : k === 'surf-d' ? 'detail' : null
}
