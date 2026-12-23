import { Effect, EffectAttribute } from 'postprocessing'
import * as THREE from 'three'

/**
 * The warm colour grade (design.md §7.2): +saturation, a touch of contrast and brightness.
 * Same maths as postprocessing's HueSaturation + BrightnessContrast, but clamped to
 * [0, 1]: their unclamped output dips below zero in dark, saturated pixels, and the
 * final sRGB pow() of a negative turns black on Apple GPUs.
 */
export class Grade extends Effect {
  constructor({ saturation = 0.1, brightness = 0.01, contrast = 0.05 } = {}) {
    super(
      'Grade',
      `
uniform float saturation;
uniform float brightness;
uniform float contrast;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  vec3 diff = vec3((c.r + c.g + c.b) / 3.0) - c;
  c += diff * (1.0 - 1.0 / (1.001 - saturation));
  // brightness / contrast on perceived values (≈ gamma 2), not linear light: in linear, the contrast
  // step subtracts the same amount from every channel, which zeroes red and green in dark pixels and
  // turned every night shadow pure navy
  vec3 g = sqrt(max(c, 0.0));
  g = (g + vec3(brightness - 0.5)) / (1.0 - contrast) + vec3(0.5);
  g = clamp(g, 0.0, 1.0);
  outputColor = vec4(g * g, inputColor.a);
}`,
      {
        uniforms: new Map<string, THREE.Uniform>([
          ['saturation', new THREE.Uniform(saturation)],
          ['brightness', new THREE.Uniform(brightness)],
          ['contrast', new THREE.Uniform(contrast)],
        ]),
      },
    )
  }
}

/**
 * Keeps the rendered frame finite before the bloom reads it. A single Inf or NaN pixel (a specular glint
 * past half-float range, a 0/0 in some shader) is spread across the screen by the bloom's blur, and
 * Safari then shows a black frame. Runs as its own pass so the bloom sees the cleaned image.
 */
export class Sanitize extends Effect {
  constructor() {
    super(
      'Sanitize',
      `
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  float a = inputColor.a;
  if (isnan(a) || isinf(a)) a = 1.0;
  outputColor = vec4(clamp(c, 0.0, 64.0), clamp(a, 0.0, 1.0));
}`,
    )
  }
}

/**
 * Sun shafts: where open sky shows near a low sun (between buildings, through trees), its light streaks toward you
 * through the haze. A radial blur of "is this sky, and how near the sun" from each pixel toward the sun's place on
 * screen, read straight from the depth buffer (the sky is wherever nothing was drawn). Strength 0 is off: the sun
 * overhead, night, or looking away from it.
 */
export class SunShafts extends Effect {
  constructor() {
    super(
      'SunShafts',
      `
uniform vec2 sunUv;
uniform float strength;
uniform vec3 sunColor;
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  if (strength <= 0.0) {
    outputColor = inputColor;
    return;
  }
  vec2 delta = (sunUv - uv) * (0.85 / 40.0);
  vec2 c = uv;
  float decay = 1.0;
  float acc = 0.0;
  for (int i = 0; i < 40; i++) {
    c += delta;
    vec2 cc = clamp(c, vec2(0.001), vec2(0.999));
    float sky = step(0.9999999, readDepth(cc));
    vec2 off = (cc - sunUv) * vec2(aspect, 1.0);
    acc += sky * decay * exp(-dot(off, off) * 9.0);
    decay *= 0.965;
  }
  outputColor = vec4(inputColor.rgb + sunColor * (acc * strength / 40.0), inputColor.a);
}`,
      {
        attributes: EffectAttribute.DEPTH,
        uniforms: new Map<string, THREE.Uniform>([
          ['sunUv', new THREE.Uniform(new THREE.Vector2(0.5, 0.5))],
          ['strength', new THREE.Uniform(0)],
          ['sunColor', new THREE.Uniform(new THREE.Color('#FFD9A0'))],
        ]),
      },
    )
  }
}
