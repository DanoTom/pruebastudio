import { publicAssetUrl } from '../utils/assetUrl'

export type EditorTab = 'body' | 'face' | 'skin' | 'hair' | 'studio'

export type CameraPresetId = 'full' | 'portrait' | 'profile' | 'eyes'

export type LightingPresetId = 'studio3pt' | 'daylight' | 'dramatic' | 'warm'

export type HairStyleId = 'short02' | 'bob02' | 'long01' | 'afro01' | 'bald'

export type ModelMode = 'cc0_makehuman' | 'procedural' | 'custom_glb'

export interface BodyParams {
  /** Overall stature [-1, 1] -> ~158cm to 194cm */
  height: number
  /** Skeletal/structural muscularity [-1, 1] */
  muscle: number
  /** Subcutaneous body fat percentage [-1, 1] */
  bodyFat: number
  /** Clavicle/shoulder breadth [-1, 1] */
  shoulderWidth: number
  /** Feminine (-1) to Masculine (+1) structural morphology */
  build: number
  /** Age maturity [0, 1] */
  age: number
}

export interface FaceParams {
  /** Mandible & jawline breadth [-1, 1] */
  jawWidth: number
  /** Chin prominence [-1, 1] */
  chinSize: number
  /** Nasal bridge & alar width [-1, 1] */
  noseWidth: number
  /** Nose length [-1, 1] */
  noseLength: number
  /** Nose tip projection / height [-1, 1] */
  noseHeight: number
  /** Orbital & eye aperture size [-1, 1] */
  eyeSize: number
  /** Interpupillary eye spacing [-1, 1] */
  eyeSpacing: number
  /** Canthal tilt [-1, 1] */
  eyeTilt: number
  /** Zygomatic cheekbone prominence [-1, 1] */
  cheekbones: number
  /** Lip fullness [-1, 1] */
  lipsFullness: number
  /** Mouth breadth [-1, 1] */
  mouthWidth: number
  /** Forehead proportion [-1, 1] */
  foreheadHeight: number
}

export interface SkinParams {
  /** Epidermal melanin concentration [0 = porcelain, 1 = deep ebony] */
  melanin: number
  /** Dermal hemoglobin / vascular warmth [0 = cool/olive, 1 = rosy/warm] */
  hemoglobin: number
  /** Base surface micro-roughness [0.22, 0.85] */
  roughness: number
  /** High-frequency pore relief & micro-texture detail [0, 1] */
  porosity: number
  /** Specular sebum / clearcoat sweat sheen [0, 1] */
  skinGloss: number
  /** Organic clustered freckle density [0, 1] */
  freckles: number
  /** Fine expression & dermal wrinkle normal blend [0, 1] */
  wrinkles: number
  /** Subsurface Scattering red-shift intensity [0, 1] */
  subsurface: number
}

export interface EyesHairParams {
  /** Iris primary pigment color (hex) */
  irisColor: string
  /** Limbal ring contrast & anterior chamber depth [0, 1] */
  irisDepth: number
  /** Active hairstyle asset */
  hairStyle: HairStyleId
  /** Hair & eyebrow pigment color (hex) */
  hairColor: string
  /** Hair roughness / silkiness [0.25, 0.85] */
  hairRoughness: number
  /** Minimalist studio attire visibility */
  showOutfit: boolean
  /** Studio attire tint (hex) */
  outfitColor: string
}

export interface StudioParams {
  lightingPreset: LightingPresetId
  /** Key light horizontal orbit angle in degrees [-180, 180] */
  keyAzimuth: number
  /** Key light elevation angle in degrees [8, 82] */
  keyElevation: number
  /** Key light luminous intensity [0.2, 6.0] */
  keyIntensity: number
  /** Key light correlated color temperature in Kelvin [2400, 9000] */
  keyKelvin: number
  /** Studio IBL / Environment reflection strength [0.1, 2.2] */
  envIntensity: number
  /** Subtle post-processing bloom intensity [0, 0.7] */
  bloomIntensity: number
  /** Tone mapping exposure [0.7, 1.45] */
  exposure: number
  /** Gentle turntable auto-rotation */
  turntable: boolean
  /** Topology wireframe inspection overlay */
  wireframe: boolean
}

export interface HairCatalogEntry {
  id: HairStyleId
  label: string
  subtitle: string
  file: string | null
}

export const HAIR_CATALOG: HairCatalogEntry[] = [
  { id: 'short02', label: 'Corto Texturizado', subtitle: 'Alpha Cards CC0', file: publicAssetUrl('assets/models/hair_short02.glb') },
  { id: 'bob02', label: 'Bob Clásico', subtitle: 'Alpha Cards CC0', file: publicAssetUrl('assets/models/hair_bob02.glb') },
  { id: 'long01', label: 'Largo en Capas', subtitle: 'Alpha Cards CC0', file: publicAssetUrl('assets/models/hair_long01.glb') },
  { id: 'afro01', label: 'Afro Natural', subtitle: 'Volumen CC0', file: publicAssetUrl('assets/models/hair_afro01.glb') },
  { id: 'bald', label: 'Rapado / Sin Cabello', subtitle: 'Estudio Craneal', file: null },
]

export const IRIS_PRESETS: Array<{ name: string; hex: string }> = [
  { name: 'Ámbar Oscuro', hex: '#5b3921' },
  { name: 'Avellana', hex: '#7a5c32' },
  { name: 'Verde Bosque', hex: '#48684b' },
  { name: 'Azul Acero', hex: '#4a7291' },
  { name: 'Gris Tormenta', hex: '#6c7782' },
  { name: 'Ébano', hex: '#281c15' },
  { name: 'Azul Hielo', hex: '#78a5be' },
  { name: 'Miel Dorado', hex: '#9b6d2e' },
]

export const HAIR_COLOR_PRESETS: Array<{ name: string; hex: string }> = [
  { name: 'Azabache', hex: '#181514' },
  { name: 'Castaño Oscuro', hex: '#38251a' },
  { name: 'Castaño Cálido', hex: '#63412b' },
  { name: 'Cobrizo', hex: '#8b4224' },
  { name: 'Rubio Ceniza', hex: '#a9916b' },
  { name: 'Rubio Platino', hex: '#d7cab1' },
  { name: 'Plata Natural', hex: '#9ea1a6' },
]

export const OUTFIT_COLOR_PRESETS: Array<{ name: string; hex: string }> = [
  { name: 'Grafito', hex: '#2a2d33' },
  { name: 'Piedra', hex: '#7d7a74' },
  { name: 'Oliva', hex: '#4a5143' },
  { name: 'Pizarra', hex: '#374759' },
  { name: 'Arena', hex: '#b4a591' },
]

export interface LightingPresetConfig {
  id: LightingPresetId
  label: string
  description: string
  keyAzimuth: number
  keyElevation: number
  keyIntensity: number
  keyKelvin: number
  fillIntensity: number
  fillColor: string
  rimIntensity: number
  rimColor: string
  envIntensity: number
  exposure: number
  bloomIntensity: number
  cycloramaTint: string
  backgroundColor: string
}

export const LIGHTING_PRESETS: Record<LightingPresetId, LightingPresetConfig> = {
  studio3pt: {
    id: 'studio3pt',
    label: 'Estudio 3 Puntos',
    description: 'Key, Fill y Rim equilibrados sobre ciclorama blanco neutro.',
    keyAzimuth: 38,
    keyElevation: 36,
    keyIntensity: 2.55,
    keyKelvin: 5600,
    fillIntensity: 0.95,
    fillColor: '#dce8f8',
    rimIntensity: 1.55,
    rimColor: '#f5f8ff',
    envIntensity: 0.88,
    exposure: 1.04,
    bloomIntensity: 0.22,
    cycloramaTint: '#f2f3f5',
    backgroundColor: '#eaecf0',
  },
  daylight: {
    id: 'daylight',
    label: 'Luz Natural Día',
    description: 'Luz solar diurna limpia con relleno celeste difuso (HDRI IBL).',
    keyAzimuth: -28,
    keyElevation: 56,
    keyIntensity: 3.1,
    keyKelvin: 6300,
    fillIntensity: 1.25,
    fillColor: '#cfe2ff',
    rimIntensity: 0.9,
    rimColor: '#e7f2ff',
    envIntensity: 1.15,
    exposure: 1.06,
    bloomIntensity: 0.26,
    cycloramaTint: '#f5f7fa',
    backgroundColor: '#e8eef5',
  },
  dramatic: {
    id: 'dramatic',
    label: 'Dramática / Cine',
    description: 'Claroscuro Rembrandt de alto contraste y contraluz recortado.',
    keyAzimuth: 64,
    keyElevation: 28,
    keyIntensity: 3.85,
    keyKelvin: 5100,
    fillIntensity: 0.22,
    fillColor: '#6d82a8',
    rimIntensity: 2.85,
    rimColor: '#d9e6ff',
    envIntensity: 0.36,
    exposure: 0.98,
    bloomIntensity: 0.32,
    cycloramaTint: '#d6d9df',
    backgroundColor: '#bfc4cc',
  },
  warm: {
    id: 'warm',
    label: 'Luz Cálida',
    description: 'Tungsteno dorado suave que realza el subsurface scattering de la piel.',
    keyAzimuth: -48,
    keyElevation: 24,
    keyIntensity: 2.95,
    keyKelvin: 3500,
    fillIntensity: 0.72,
    fillColor: '#e5d4c5',
    rimIntensity: 1.85,
    rimColor: '#ffd4a3',
    envIntensity: 0.78,
    exposure: 1.05,
    bloomIntensity: 0.3,
    cycloramaTint: '#f3ede5',
    backgroundColor: '#e8dfd5',
  },
}

export interface CameraPresetConfig {
  id: CameraPresetId
  label: string
  position: [number, number, number]
  target: [number, number, number]
  fov: number
}

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetConfig> = {
  full: {
    id: 'full',
    label: 'Cuerpo Completo',
    position: [0.0, 1.06, 3.05],
    target: [0.0, 0.92, 0.0],
    fov: 35,
  },
  portrait: {
    id: 'portrait',
    label: 'Rostro / Primer Plano',
    position: [0.0, 1.54, 0.74],
    target: [0.0, 1.52, 0.04],
    fov: 32,
  },
  profile: {
    id: 'profile',
    label: 'Perfil Lateral',
    position: [0.76, 1.53, 0.14],
    target: [0.0, 1.51, 0.03],
    fov: 32,
  },
  eyes: {
    id: 'eyes',
    label: 'Detalle Mirada',
    position: [0.08, 1.565, 0.43],
    target: [0.0, 1.555, 0.06],
    fov: 28,
  },
}
