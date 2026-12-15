import * as THREE from 'three'

export interface ProceduralSkinTexturePack {
  poreNormalMap: THREE.DataTexture
  wrinkleNormalMap: THREE.DataTexture
  freckleMaskMap: THREE.DataTexture
  roughnessMicroMap: THREE.DataTexture
  neutralNormalMap: THREE.DataTexture
  irisDetailMap: THREE.CanvasTexture
  dispose: () => void
}

/** Fast deterministic 2D hash in [0, 1) */
function hash2(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123
  return n - Math.floor(n)
}

/** Seamless tileable 2D value noise */
function tileableNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period
  const y = v * period
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi

  const uCurve = xf * xf * (3 - 2 * xf)
  const vCurve = yf * yf * (3 - 2 * yf)

  const x0 = ((xi % period) + period) % period
  const x1 = (x0 + 1) % period
  const y0 = ((yi % period) + period) % period
  const y1 = (y0 + 1) % period

  const a = hash2(x0, y0, seed)
  const b = hash2(x1, y0, seed)
  const c = hash2(x0, y1, seed)
  const d = hash2(x1, y1, seed)

  return (a * (1 - uCurve) + b * uCurve) * (1 - vCurve) + (c * (1 - uCurve) + d * uCurve) * vCurve
}

/** Tileable cellular Voronoi distance for realistic dermal micro-pores */
function tileableVoronoi(u: number, v: number, cells: number, seed: number): number {
  const gx = u * cells
  const gy = v * cells
  const ix = Math.floor(gx)
  const iy = Math.floor(gy)
  let minDist = 999

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = (((ix + dx) % cells) + cells) % cells
      const cy = (((iy + dy) % cells) + cells) % cells
      const px = ix + dx + 0.15 + hash2(cx, cy, seed) * 0.7
      const py = iy + dy + 0.15 + hash2(cx, cy, seed + 19.3) * 0.7
      const ddx = px - gx
      const ddy = py - gy
      const d = Math.sqrt(ddx * ddx + ddy * ddy)
      if (d < minDist) minDist = d
    }
  }
  return Math.min(minDist, 1.0)
}

/** Converts a seamless float heightfield into a tangent-space RGB normal DataTexture */
function heightFieldToNormalTexture(
  heights: Float32Array,
  size: number,
  strength: number,
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4)

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size
    const yp = (y + 1) % size
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size
      const xp = (x + 1) % size

      const hL = heights[y * size + xm]
      const hR = heights[y * size + xp]
      const hD = heights[ym * size + x]
      const hU = heights[yp * size + x]

      const dx = (hL - hR) * strength
      const dy = (hD - hU) * strength
      const dz = 1.0
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz)

      const idx = (y * size + x) * 4
      data[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255)
      data[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255)
      data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255)
      data[idx + 3] = 255
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.NoColorSpace
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.needsUpdate = true
  return tex
}

function buildPoreNormalMap(size = 256): THREE.DataTexture {
  const heights = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const v = y / size
    for (let x = 0; x < size; x++) {
      const u = x / size
      // Primary pores (small dimples) + fine dermal triangle/diamond micro-ridges
      const dPrimary = tileableVoronoi(u, v, 24, 11)
      const poreDimple = Math.pow(Math.min(dPrimary / 0.34, 1.0), 1.7)
      const dSecondary = tileableVoronoi(u, v, 44, 37)
      const microCell = Math.pow(Math.min(dSecondary / 0.42, 1.0), 1.4)
      const ridge = tileableNoise(u, v, 32, 71) * 0.35 + tileableNoise(u, v, 64, 93) * 0.15
      heights[y * size + x] = poreDimple * 0.52 + microCell * 0.28 + ridge * 0.2
    }
  }
  return heightFieldToNormalTexture(heights, size, 2.35)
}

function buildWrinkleNormalMap(size = 256): THREE.DataTexture {
  const heights = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const v = y / size
    for (let x = 0; x < size; x++) {
      const u = x / size
      // Layered warped sinusoidal expression folds + dermal cross-hatching
      const warpX = tileableNoise(u, v, 6, 17) * 0.18
      const warpY = tileableNoise(u, v, 8, 29) * 0.16
      const fold1 = Math.sin((v + warpY) * Math.PI * 10) * 0.5 + 0.5
      const crease1 = 1 - Math.pow(Math.abs(fold1 * 2 - 1), 0.55)
      const fold2 = Math.sin(((u * 0.5 + v * 0.85) + warpX) * Math.PI * 16) * 0.5 + 0.5
      const crease2 = 1 - Math.pow(Math.abs(fold2 * 2 - 1), 0.65)
      const micro = tileableNoise(u, v, 24, 53)
      heights[y * size + x] = (1 - crease1 * 0.55 - crease2 * 0.3) * 0.82 + micro * 0.18
    }
  }
  return heightFieldToNormalTexture(heights, size, 2.8)
}

function buildFreckleMaskMap(size = 256): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    const v = y / size
    for (let x = 0; x < size; x++) {
      const u = x / size
      // Organic patchy clustering so freckles gather naturally rather than uniformly
      const cluster = tileableNoise(u, v, 7, 101) * 0.65 + tileableNoise(u, v, 14, 211) * 0.35
      const spotA = tileableVoronoi(u, v, 30, 307)
      const spotB = tileableVoronoi(u, v, 52, 419)

      const freckleA = Math.max(0, 1 - spotA / 0.17)
      const freckleB = Math.max(0, 1 - spotB / 0.14)
      const raw = Math.max(freckleA * freckleA, freckleB * freckleB * 0.85)
      const density = THREE.MathUtils.clamp(raw * Math.max(0, (cluster - 0.26) * 1.9), 0, 1)

      const val = Math.round(density * 255)
      const idx = (y * size + x) * 4
      data[idx] = val
      data[idx + 1] = val
      data[idx + 2] = val
      data[idx + 3] = 255
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.NoColorSpace
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.needsUpdate = true
  return tex
}

function buildRoughnessMicroMap(size = 256): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    const v = y / size
    for (let x = 0; x < size; x++) {
      const u = x / size
      const macro = tileableNoise(u, v, 8, 503)
      const fine = tileableNoise(u, v, 28, 607)
      // Values stay tightly around [0.76, 1.0] so material.roughness slider remains predictable
      const r = 0.78 + (macro * 0.6 + fine * 0.4) * 0.22
      const val = Math.round(THREE.MathUtils.clamp(r, 0, 1) * 255)
      const idx = (y * size + x) * 4
      data[idx] = val
      data[idx + 1] = val
      data[idx + 2] = val
      data[idx + 3] = 255
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.NoColorSpace
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.needsUpdate = true
  return tex
}

function buildNeutralNormalMap(): THREE.DataTexture {
  const data = new Uint8Array([128, 128, 255, 255])
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat)
  tex.colorSpace = THREE.NoColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Generates an anatomically detailed radial iris fiber texture (limbal ring, stromal crypts,
 * golden collarette ring, and crisp central pupil). Multiplied by the chosen iris pigment color.
 */
function buildIrisDetailTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const cx = size / 2
  const cy = size / 2
  const maxR = size * 0.49

  ctx.fillStyle = '#0a0a0c'
  ctx.fillRect(0, 0, size, size)

  // Base radial iris gradient (darker limbal perimeter -> luminous mid-stroma -> warm collarette)
  const baseGrad = ctx.createRadialGradient(cx, cy, maxR * 0.2, cx, cy, maxR)
  baseGrad.addColorStop(0.0, '#070709')
  baseGrad.addColorStop(0.24, '#08080a')
  baseGrad.addColorStop(0.29, '#c2b59f')
  baseGrad.addColorStop(0.42, '#f0ece4')
  baseGrad.addColorStop(0.76, '#b8b6b2')
  baseGrad.addColorStop(0.92, '#3a3b42')
  baseGrad.addColorStop(1.0, '#181a1f')
  ctx.fillStyle = baseGrad
  ctx.beginPath()
  ctx.arc(cx, cy, maxR, 0, Math.PI * 2)
  ctx.fill()

  // Radial iris stroma fibers & crypts
  const rayCount = 240
  for (let i = 0; i < rayCount; i++) {
    const angle = (i / rayCount) * Math.PI * 2
    const jitter = hash2(i, 7, 13) * 0.03
    const len = maxR * (0.68 + hash2(i, 23, 5) * 0.24)
    const inner = maxR * (0.26 + hash2(i, 11, 9) * 0.08)
    const bright = hash2(i, 41, 3) > 0.45

    ctx.strokeStyle = bright ? 'rgba(255, 252, 245, 0.26)' : 'rgba(20, 22, 26, 0.34)'
    ctx.lineWidth = 1.2 + hash2(i, 59, 17) * 2.1
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner)
    ctx.quadraticCurveTo(
      cx + Math.cos(angle + jitter) * (inner + len) * 0.5,
      cy + Math.sin(angle + jitter) * (inner + len) * 0.5,
      cx + Math.cos(angle) * len,
      cy + Math.sin(angle) * len,
    )
    ctx.stroke()
  }

  // Subtle dark central pupil with soft feathered iris border
  const pupilGrad = ctx.createRadialGradient(cx, cy, maxR * 0.12, cx, cy, maxR * 0.31)
  pupilGrad.addColorStop(0.0, '#020203')
  pupilGrad.addColorStop(0.76, '#050507')
  pupilGrad.addColorStop(1.0, 'rgba(5, 5, 7, 0)')
  ctx.fillStyle = pupilGrad
  ctx.beginPath()
  ctx.arc(cx, cy, maxR * 0.32, 0, Math.PI * 2)
  ctx.fill()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

export function createProceduralSkinTexturePack(): ProceduralSkinTexturePack {
  const poreNormalMap = buildPoreNormalMap(128)
  const wrinkleNormalMap = buildWrinkleNormalMap(128)
  const freckleMaskMap = buildFreckleMaskMap(128)
  const roughnessMicroMap = buildRoughnessMicroMap(128)
  const neutralNormalMap = buildNeutralNormalMap()
  const irisDetailMap = buildIrisDetailTexture(512)

  return {
    poreNormalMap,
    wrinkleNormalMap,
    freckleMaskMap,
    roughnessMicroMap,
    neutralNormalMap,
    irisDetailMap,
    dispose: () => {
      poreNormalMap.dispose()
      wrinkleNormalMap.dispose()
      freckleMaskMap.dispose()
      roughnessMicroMap.dispose()
      neutralNormalMap.dispose()
      irisDetailMap.dispose()
    },
  }
}
