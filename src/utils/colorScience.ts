import * as THREE from 'three'

/**
 * Converts correlated color temperature (Kelvin, 1800K - 12000K) into an sRGB THREE.Color
 * using Tanner Helland's Planckian locus approximation.
 */
export function kelvinToColor(kelvin: number, target = new THREE.Color()): THREE.Color {
  const temp = THREE.MathUtils.clamp(kelvin, 1800, 12000) / 100
  let r: number
  let g: number
  let b: number

  if (temp <= 66) {
    r = 255
    g = 99.4708025861 * Math.log(temp) - 161.1195681661
    b = temp <= 19 ? 0 : 138.5177312231 * Math.log(temp - 10) - 305.0447927307
  } else {
    r = 329.698727446 * Math.pow(temp - 60, -0.1332047592)
    g = 288.1221695283 * Math.pow(temp - 60, -0.0755148492)
    b = 255
  }

  target.setRGB(
    THREE.MathUtils.clamp(r, 0, 255) / 255,
    THREE.MathUtils.clamp(g, 0, 255) / 255,
    THREE.MathUtils.clamp(b, 0, 255) / 255,
    THREE.SRGBColorSpace,
  )
  return target
}

export function kelvinToCssHex(kelvin: number): string {
  return `#${kelvinToColor(kelvin).getHexString()}`
}

export interface BiophysicalSkinColors {
  /** Preview hex in sRGB for UI swatches */
  previewHex: string
  /** Linear tint applied to neutralized albedo texture (accounts for MakeHuman baked texture luminance gain) */
  albedoTint: THREE.Color
  /** Direct albedo color for procedural fallback mesh (no albedo texture gain needed) */
  proceduralAlbedo: THREE.Color
  /** Warm dermal hemoglobin scatter color for Subsurface Scattering shader */
  subsurfaceColor: THREE.Color
}

interface SkinStop {
  melanin: number
  rgb: [number, number, number] // sRGB 0..1
}

// Empirically balanced Fitzpatrick I -> VI biophysical skin stops (neutral studio white balance)
const MELANIN_CURVE: SkinStop[] = [
  { melanin: 0.0, rgb: [0.955, 0.835, 0.765] }, // Very fair porcelain
  { melanin: 0.22, rgb: [0.895, 0.735, 0.63] }, // Fair warm peach
  { melanin: 0.45, rgb: [0.79, 0.595, 0.475] }, // Light-medium olive/golden
  { melanin: 0.68, rgb: [0.605, 0.41, 0.305] }, // Warm bronze / tan
  { melanin: 0.86, rgb: [0.405, 0.255, 0.185] }, // Rich brown
  { melanin: 1.0, rgb: [0.235, 0.145, 0.108] }, // Deep ebony
]

/**
 * Evaluates physically-inspired epidermal melanin + dermal hemoglobin skin reflectance.
 * - Higher melanin increases broadband absorption with steeper blue/green attenuation.
 * - Higher hemoglobin adds oxygenated blood warmth (subtle red/rose shift, reduced green).
 */
export function computeSkinColors(melaninInput: number, hemoglobinInput: number): BiophysicalSkinColors {
  const m = THREE.MathUtils.clamp(melaninInput, 0, 1)
  const h = THREE.MathUtils.clamp(hemoglobinInput, 0, 1)

  // Piecewise smooth interpolation along biophysical melanin curve
  let low = MELANIN_CURVE[0]
  let high = MELANIN_CURVE[MELANIN_CURVE.length - 1]
  for (let i = 0; i < MELANIN_CURVE.length - 1; i++) {
    if (m >= MELANIN_CURVE[i].melanin && m <= MELANIN_CURVE[i + 1].melanin) {
      low = MELANIN_CURVE[i]
      high = MELANIN_CURVE[i + 1]
      break
    }
  }
  const span = Math.max(0.0001, high.melanin - low.melanin)
  const t = (m - low.melanin) / span
  const smoothT = t * t * (3 - 2 * t)

  let r = THREE.MathUtils.lerp(low.rgb[0], high.rgb[0], smoothT)
  let g = THREE.MathUtils.lerp(low.rgb[1], high.rgb[1], smoothT)
  let b = THREE.MathUtils.lerp(low.rgb[2], high.rgb[2], smoothT)

  // Apply hemoglobin shift centered around 0.5 (0 = cooler/olive undertone, 1 = rosy vascular undertone)
  const hDelta = (h - 0.5) * 2 // [-1, 1]
  const vascularWeight = 1 - m * 0.45 // slightly attenuated by heavier melanin absorption
  r = THREE.MathUtils.clamp(r + hDelta * 0.048 * vascularWeight, 0.05, 0.99)
  g = THREE.MathUtils.clamp(g - hDelta * 0.032 * vascularWeight, 0.04, 0.96)
  b = THREE.MathUtils.clamp(b - hDelta * 0.022 * vascularWeight, 0.03, 0.95)

  const proceduralAlbedo = new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace)
  const previewHex = `#${proceduralAlbedo.getHexString()}`

  // MakeHuman CC0 base_body.glb carries a neutralized skin_albedo texture whose average
  // luminance is ~0.62 (extras.tint.gain = 1.6129). Scaling the linear color preserves the
  // photo-scanned tonal nuances while faithfully reproducing the chosen melanin/hemoglobin tone.
  const albedoTint = proceduralAlbedo.clone().multiplyScalar(1.56)

  // Dermal hemoglobin scatter color: warm crimson-orange for fair/medium skin,
  // deepening to rich terracotta-burgundy at high melanin levels.
  const sssR = THREE.MathUtils.lerp(0.95, 0.62, m)
  const sssG = THREE.MathUtils.lerp(0.24, 0.13, m) * (1 - h * 0.25)
  const sssB = THREE.MathUtils.lerp(0.14, 0.06, m) * (1 - h * 0.3)
  const subsurfaceColor = new THREE.Color().setRGB(sssR, sssG, sssB, THREE.SRGBColorSpace)

  return {
    previewHex,
    albedoTint,
    proceduralAlbedo,
    subsurfaceColor,
  }
}

/**
 * Estimates human height in centimeters from the [-1, 1] height morph slider.
 */
export function heightSliderToCm(heightSlider: number, buildSlider: number): number {
  const baseCm = 171 + buildSlider * 5.5
  return Math.round(baseCm + heightSlider * 17.5)
}
