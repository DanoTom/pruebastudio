import { create } from 'zustand'
import {
  type BodyParams,
  type CameraPresetId,
  type EditorTab,
  type EyesHairParams,
  type FaceParams,
  HAIR_CATALOG,
  HAIR_COLOR_PRESETS,
  IRIS_PRESETS,
  LIGHTING_PRESETS,
  type LightingPresetId,
  type ModelMode,
  OUTFIT_COLOR_PRESETS,
  type SkinParams,
  type StudioParams,
} from '../types/character'

export interface StudioState {
  activeTab: EditorTab
  cameraPreset: CameraPresetId
  cameraTrigger: number

  modelMode: ModelMode
  cc0Available: boolean
  customGlbUrl: string | null
  customGlbName: string | null
  customMorphNames: string[]
  customMorphValues: Record<string, number>

  body: BodyParams
  face: FaceParams
  skin: SkinParams
  eyesHair: EyesHairParams
  studio: StudioParams

  // Transient UI feedback
  statusToast: string | null

  // Actions
  setActiveTab: (tab: EditorTab) => void
  setCameraPreset: (preset: CameraPresetId) => void
  setModelMode: (mode: ModelMode) => void
  setCc0Available: (available: boolean) => void

  setBodyParam: <K extends keyof BodyParams>(key: K, value: BodyParams[K]) => void
  setFaceParam: <K extends keyof FaceParams>(key: K, value: FaceParams[K]) => void
  setSkinParam: <K extends keyof SkinParams>(key: K, value: SkinParams[K]) => void
  setEyesHairParam: <K extends keyof EyesHairParams>(key: K, value: EyesHairParams[K]) => void
  setStudioParam: <K extends keyof StudioParams>(key: K, value: StudioParams[K]) => void
  applyLightingPreset: (preset: LightingPresetId) => void

  loadCustomGlb: (url: string, name: string) => void
  setCustomMorphNames: (names: string[]) => void
  setCustomMorphValue: (name: string, value: number) => void
  clearCustomGlb: () => void

  randomizeCharacter: () => void
  resetCharacter: () => void
  applyArchetype: (archetype: 'editorial' | 'athletic' | 'classic' | 'sculpt') => void
  showToast: (message: string) => void
}

const DEFAULT_BODY: BodyParams = {
  height: 0.1,
  muscle: 0.18,
  bodyFat: -0.1,
  shoulderWidth: 0.08,
  build: 0.15,
  age: 0.12,
}

const DEFAULT_FACE: FaceParams = {
  jawWidth: 0.08,
  chinSize: 0.05,
  noseWidth: -0.05,
  noseLength: 0.04,
  noseHeight: 0.08,
  eyeSize: 0.06,
  eyeSpacing: 0.0,
  eyeTilt: 0.05,
  cheekbones: 0.22,
  lipsFullness: 0.08,
  mouthWidth: 0.0,
  foreheadHeight: 0.0,
}

const DEFAULT_SKIN: SkinParams = {
  melanin: 0.34,
  hemoglobin: 0.54,
  roughness: 0.46,
  porosity: 0.42,
  skinGloss: 0.28,
  freckles: 0.16,
  wrinkles: 0.14,
  subsurface: 0.58,
}

const DEFAULT_EYES_HAIR: EyesHairParams = {
  irisColor: '#48684b',
  irisDepth: 0.65,
  hairStyle: 'short02',
  hairColor: '#38251a',
  hairRoughness: 0.46,
  showOutfit: true,
  outfitColor: '#2a2d33',
}

const initialLighting = LIGHTING_PRESETS.studio3pt

const DEFAULT_STUDIO: StudioParams = {
  lightingPreset: 'studio3pt',
  keyAzimuth: initialLighting.keyAzimuth,
  keyElevation: initialLighting.keyElevation,
  keyIntensity: initialLighting.keyIntensity,
  keyKelvin: initialLighting.keyKelvin,
  envIntensity: initialLighting.envIntensity,
  bloomIntensity: initialLighting.bloomIntensity,
  exposure: initialLighting.exposure,
  turntable: false,
  wireframe: false,
}

/** Clamped quasi-Gaussian random sampler to preserve anatomical plausibility */
function realisticRand(min: number, max: number, bias = 0): number {
  const u = (Math.random() + Math.random() + Math.random()) / 3 // centered bell [0, 1]
  const value = min + u * (max - min) + bias
  return Math.round(Math.max(min, Math.min(max, value)) * 100) / 100
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

let toastTimer: ReturnType<typeof setTimeout> | null = null

export const useStudioStore = create<StudioState>((set, get) => ({
  activeTab: 'body',
  cameraPreset: 'full',
  cameraTrigger: 0,

  modelMode: 'cc0_makehuman',
  cc0Available: true,
  customGlbUrl: null,
  customGlbName: null,
  customMorphNames: [],
  customMorphValues: {},

  body: { ...DEFAULT_BODY },
  face: { ...DEFAULT_FACE },
  skin: { ...DEFAULT_SKIN },
  eyesHair: { ...DEFAULT_EYES_HAIR },
  studio: { ...DEFAULT_STUDIO },

  statusToast: null,

  setActiveTab: (activeTab) => set({ activeTab }),

  setCameraPreset: (cameraPreset) =>
    set((state) => ({
      cameraPreset,
      cameraTrigger: state.cameraTrigger + 1,
    })),

  setModelMode: (modelMode) => set({ modelMode }),

  setCc0Available: (cc0Available) =>
    set((state) => ({
      cc0Available,
      modelMode: !cc0Available && state.modelMode === 'cc0_makehuman' ? 'procedural' : state.modelMode,
    })),

  setBodyParam: (key, value) =>
    set((state) => ({
      body: { ...state.body, [key]: value },
    })),

  setFaceParam: (key, value) =>
    set((state) => ({
      face: { ...state.face, [key]: value },
    })),

  setSkinParam: (key, value) =>
    set((state) => ({
      skin: { ...state.skin, [key]: value },
    })),

  setEyesHairParam: (key, value) =>
    set((state) => ({
      eyesHair: { ...state.eyesHair, [key]: value },
    })),

  setStudioParam: (key, value) =>
    set((state) => ({
      studio: { ...state.studio, [key]: value },
    })),

  applyLightingPreset: (presetId) => {
    const cfg = LIGHTING_PRESETS[presetId]
    set((state) => ({
      studio: {
        ...state.studio,
        lightingPreset: presetId,
        keyAzimuth: cfg.keyAzimuth,
        keyElevation: cfg.keyElevation,
        keyIntensity: cfg.keyIntensity,
        keyKelvin: cfg.keyKelvin,
        envIntensity: cfg.envIntensity,
        exposure: cfg.exposure,
        bloomIntensity: cfg.bloomIntensity,
      },
    }))
  },

  loadCustomGlb: (url, name) => {
    const prev = get().customGlbUrl
    if (prev && prev.startsWith('blob:')) {
      URL.revokeObjectURL(prev)
    }
    set({
      customGlbUrl: url,
      customGlbName: name,
      customMorphNames: [],
      customMorphValues: {},
      modelMode: 'custom_glb',
    })
    get().showToast(`Modelo importado: ${name}`)
  },

  setCustomMorphNames: (names) =>
    set(() => {
      const values: Record<string, number> = {}
      for (const n of names) values[n] = 0
      return { customMorphNames: names, customMorphValues: values }
    }),

  setCustomMorphValue: (name, value) =>
    set((state) => ({
      customMorphValues: { ...state.customMorphValues, [name]: value },
    })),

  clearCustomGlb: () => {
    const prev = get().customGlbUrl
    if (prev && prev.startsWith('blob:')) {
      URL.revokeObjectURL(prev)
    }
    set((state) => ({
      customGlbUrl: null,
      customGlbName: null,
      customMorphNames: [],
      customMorphValues: {},
      modelMode: state.cc0Available ? 'cc0_makehuman' : 'procedural',
    }))
  },

  randomizeCharacter: () => {
    const build = realisticRand(-0.85, 0.85)
    const melanin = Math.round(Math.random() * 92) / 100
    const age = realisticRand(0, 0.55)
    const hairStyle = pick(HAIR_CATALOG).id

    // Harmonize natural iris & hair pigment distributions with melanin (while staying diverse)
    const hairPool =
      melanin > 0.65
        ? HAIR_COLOR_PRESETS.filter((_, idx) => idx <= 2 || idx === 6)
        : HAIR_COLOR_PRESETS
    const irisPool =
      melanin > 0.7 ? IRIS_PRESETS.filter((_, idx) => idx === 0 || idx === 1 || idx === 5 || idx === 7) : IRIS_PRESETS

    set((state) => ({
      body: {
        height: realisticRand(-0.65, 0.72),
        muscle: realisticRand(-0.45, 0.75),
        bodyFat: realisticRand(-0.55, 0.58),
        shoulderWidth: realisticRand(-0.45, 0.55, build * 0.18),
        build,
        age,
      },
      face: {
        jawWidth: realisticRand(-0.55, 0.6, build * 0.12),
        chinSize: realisticRand(-0.5, 0.55),
        noseWidth: realisticRand(-0.55, 0.55, (melanin - 0.4) * 0.2),
        noseLength: realisticRand(-0.5, 0.5),
        noseHeight: realisticRand(-0.45, 0.5),
        eyeSize: realisticRand(-0.45, 0.5),
        eyeSpacing: realisticRand(-0.4, 0.4),
        eyeTilt: realisticRand(-0.45, 0.45),
        cheekbones: realisticRand(-0.4, 0.65),
        lipsFullness: realisticRand(-0.45, 0.6),
        mouthWidth: realisticRand(-0.45, 0.45),
        foreheadHeight: realisticRand(-0.45, 0.45),
      },
      skin: {
        melanin,
        hemoglobin: realisticRand(0.28, 0.78),
        roughness: realisticRand(0.38, 0.62),
        porosity: realisticRand(0.25, 0.72),
        skinGloss: realisticRand(0.14, 0.48),
        freckles: melanin < 0.55 ? realisticRand(0, 0.65) : realisticRand(0, 0.18),
        wrinkles: realisticRand(0.05, 0.35, age * 0.55),
        subsurface: realisticRand(0.42, 0.72),
      },
      eyesHair: {
        ...state.eyesHair,
        irisColor: pick(irisPool).hex,
        irisDepth: realisticRand(0.45, 0.85),
        hairStyle,
        hairColor: pick(hairPool).hex,
        hairRoughness: realisticRand(0.36, 0.62),
        outfitColor: pick(OUTFIT_COLOR_PRESETS).hex,
      },
    }))
    get().showToast('Perfil anatómico aleatorio generado dentro de límites realistas')
  },

  resetCharacter: () => {
    set((state) => ({
      body: { ...DEFAULT_BODY },
      face: { ...DEFAULT_FACE },
      skin: { ...DEFAULT_SKIN },
      eyesHair: { ...DEFAULT_EYES_HAIR },
      studio: { ...DEFAULT_STUDIO, wireframe: state.studio.wireframe },
    }))
    get().showToast('Parámetros restablecidos al perfil base de estudio')
  },

  applyArchetype: (archetype) => {
    if (archetype === 'editorial') {
      set((state) => ({
        body: { height: 0.32, muscle: -0.05, bodyFat: -0.32, shoulderWidth: -0.1, build: -0.68, age: 0.08 },
        face: {
          jawWidth: -0.22,
          chinSize: -0.06,
          noseWidth: -0.18,
          noseLength: -0.05,
          noseHeight: 0.14,
          eyeSize: 0.25,
          eyeSpacing: 0.12,
          eyeTilt: 0.24,
          cheekbones: 0.52,
          lipsFullness: 0.34,
          mouthWidth: 0.05,
          foreheadHeight: 0.06,
        },
        skin: {
          melanin: 0.24,
          hemoglobin: 0.58,
          roughness: 0.42,
          porosity: 0.34,
          skinGloss: 0.34,
          freckles: 0.32,
          wrinkles: 0.08,
          subsurface: 0.62,
        },
        eyesHair: {
          ...state.eyesHair,
          irisColor: '#48684b',
          irisDepth: 0.74,
          hairStyle: 'long01',
          hairColor: '#63412b',
          outfitColor: '#2a2d33',
        },
      }))
    } else if (archetype === 'athletic') {
      set((state) => ({
        body: { height: 0.45, muscle: 0.74, bodyFat: -0.35, shoulderWidth: 0.52, build: 0.78, age: 0.16 },
        face: {
          jawWidth: 0.48,
          chinSize: 0.32,
          noseWidth: 0.12,
          noseLength: 0.08,
          noseHeight: 0.12,
          eyeSize: -0.08,
          eyeSpacing: 0.04,
          eyeTilt: 0.08,
          cheekbones: 0.35,
          lipsFullness: 0.04,
          mouthWidth: 0.1,
          foreheadHeight: -0.06,
        },
        skin: {
          melanin: 0.52,
          hemoglobin: 0.52,
          roughness: 0.44,
          porosity: 0.56,
          skinGloss: 0.42,
          freckles: 0.08,
          wrinkles: 0.18,
          subsurface: 0.55,
        },
        eyesHair: {
          ...state.eyesHair,
          irisColor: '#5b3921',
          irisDepth: 0.68,
          hairStyle: 'short02',
          hairColor: '#181514',
          outfitColor: '#374759',
        },
      }))
    } else if (archetype === 'classic') {
      set((state) => ({
        body: { height: 0.04, muscle: 0.12, bodyFat: 0.16, shoulderWidth: 0.05, build: -0.38, age: 0.34 },
        face: {
          jawWidth: 0.04,
          chinSize: 0.02,
          noseWidth: 0.24,
          noseLength: -0.08,
          noseHeight: -0.04,
          eyeSize: 0.16,
          eyeSpacing: 0.08,
          eyeTilt: 0.1,
          cheekbones: 0.44,
          lipsFullness: 0.46,
          mouthWidth: 0.14,
          foreheadHeight: 0.02,
        },
        skin: {
          melanin: 0.82,
          hemoglobin: 0.58,
          roughness: 0.4,
          porosity: 0.48,
          skinGloss: 0.44,
          freckles: 0.06,
          wrinkles: 0.26,
          subsurface: 0.52,
        },
        eyesHair: {
          ...state.eyesHair,
          irisColor: '#281c15',
          irisDepth: 0.72,
          hairStyle: 'afro01',
          hairColor: '#181514',
          outfitColor: '#b4a591',
        },
      }))
    } else {
      // 'sculpt' — mature weathered character portrait
      set((state) => ({
        body: { height: 0.18, muscle: 0.32, bodyFat: 0.08, shoulderWidth: 0.24, build: 0.62, age: 0.68 },
        face: {
          jawWidth: 0.34,
          chinSize: 0.22,
          noseWidth: 0.08,
          noseLength: 0.22,
          noseHeight: 0.18,
          eyeSize: -0.14,
          eyeSpacing: -0.06,
          eyeTilt: -0.1,
          cheekbones: 0.42,
          lipsFullness: -0.16,
          mouthWidth: 0.08,
          foreheadHeight: 0.16,
        },
        skin: {
          melanin: 0.38,
          hemoglobin: 0.64,
          roughness: 0.54,
          porosity: 0.74,
          skinGloss: 0.22,
          freckles: 0.22,
          wrinkles: 0.78,
          subsurface: 0.58,
        },
        eyesHair: {
          ...state.eyesHair,
          irisColor: '#6c7782',
          irisDepth: 0.62,
          hairStyle: 'bob02',
          hairColor: '#9ea1a6',
          outfitColor: '#4a5143',
        },
      }))
    }
  },

  showToast: (message) => {
    if (toastTimer) clearTimeout(toastTimer)
    set({ statusToast: message })
    toastTimer = setTimeout(() => {
      set({ statusToast: null })
      toastTimer = null
    }, 3400)
  },
}))
