# AURA Studio — Creador de Humanos 3D Fotorrealistas en WebGL

Aplicación web interactiva tipo editor AAA (estilo *MetaHuman Creator*) construida con **Vite + React 19 + TypeScript + Three.js (`@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`) + GSAP + Zustand + Tailwind CSS v4 + Lucide Icons**.

---

## 1. Investigación de Librerías y Assets Open-Source

### Librerías 3D / WebGL seleccionadas
| Paquete | Rol | Justificación para fotorrealismo web |
|---|---|---|
| `three` (`0.187`) + `@react-three/fiber` (`9.x`) | Motor WebGL2 PBR | `MeshPhysicalMaterial` nativo (clearcoat, sheen, IOR, multi-scattering), soporte completo de `SkinnedMesh` + 92 `morphTargetInfluences` en GPU. |
| `@react-three/drei` (`10.x`) | Utilidades de estudio | `OrbitControls`, `useGLTF` con precarga y `<Environment>` con `<Lightformer>` para iluminación basada en imagen (IBL) estilo softboxes fotográficos. |
| `@react-three/postprocessing` + `postprocessing` | Post-procesado HDR | `EffectComposer` con `Bloom` (`mipmapBlur` con umbral >1.0 para reflejos especulares selectivos), `SMAA` anti-aliasing, `Vignette` sutil y `ToneMapping (ACES_FILMIC)`. |
| `gsap` | Coreografía de cámara | Transiciones cinematográficas con `power3.inOut` de posición, objetivo y distancia focal (`fov`) entre presets de cámara, cancelables al vuelo si el usuario toma el control. |
| `zustand` | Estado sin re-renders | Lectura imperativa en `useFrame` vía `useStudioStore.getState()` para interpolar 92 morphs y luces a 60 FPS sin re-renderizar React. |

### Repositorios de Modelos 3D Humanos y Texturas PBR (Verificados)
- **Malla base, rig y 92 Morph Targets (CC0 1.0 — ya incluidos en `public/assets/models/`):**
  - [makehumancommunity/mpfb2](https://github.com/makehumancommunity/mpfb2) — Generador humano open-source para Blender (herramienta GPL, assets de sistema CC0).
  - [MakeHuman System Assets (CC0)](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) — Malla base, ojos multicapa (esclerótica, iris, córnea), cejas, pestañas, cabellos y prendas base.
  - [kblood/CharacterCreator](https://github.com/kblood/CharacterCreator) — Pipeline de horneado a `.glb` cuyas salidas en `output/*.glb` y `base_body.joints.json` están dedicadas a **CC0-1.0** (`LICENSE-NOTES.md`).
- **Alternativas adicionales open-source para importar mediante el cargador `.GLB`:**
  - [Blender Studio Human Base Meshes v1.4.1 (CC0)](https://www.blender.org/download/demo-files/#assets) y su conversión rigged en [doodersrage/castcut](https://github.com/doodersrage/castcut) (`public/pose-3d/body-male.glb`, `body-female.glb`, CC0).
  - [KhronosGroup/glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets) — Activos oficiales glTF 2.0 para validación PBR y morph targets.
  - [pixiv/three-vrm](https://github.com/pixiv/three-vrm) — Estándar VRM 1.0 MIT para avatares web.
  - [FarazzShaikh/THREE-CustomShaderMaterial](https://github.com/FarazzShaikh/THREE-CustomShaderMaterial) — Referencia MIT para extensión de materiales físicos Three.js.
- **Texturas PBR y HDRIs de Estudio (CC0):**
  - [Poly Haven HDRIs de Estudio](https://polyhaven.com/a/studio_small_08) (`studio_small_08`, `studio_small_09`, `blue_photo_studio`, `brown_photostudio_02`).
  - [Poly Haven Textiles & Leather](https://polyhaven.com/textures/textiles-leather) y [ambientCG PBR](https://ambientcg.com/).

---

## 2. Arquitectura del Proyecto

```text
public/assets/
  models/           # base_body.glb (CC0, 92 morphs), 4 cabellos alpha-cards, vestuario neutro
  textures/         # Carpeta opcional para texturas PBR externas (Poly Haven / ambientCG)
  hdri/             # Carpeta opcional para entornos .hdr / .exr personalizados
src/
  types/character.ts                  # Esquema tipado de biometría, rostro, piel, cabello, estudio
  store/useStudioStore.ts             # Estado Zustand, arquetipos, presets y Randomize realista
  utils/colorScience.ts               # Curva biofísica Melanina × Hemoglobina + Kelvin a RGB
  utils/proceduralTextures.ts         # Generador determinista de poros, arrugas, pecas e iris
  utils/morphEngine.ts                # Mapeo de sliders a 92 morphs + correctivos + binding de rig
  utils/exportTools.ts                # Exportador binario .GLB (GLTFExporter) y captura PNG HD
  utils/useStrictDisposable.ts        # Ciclo de vida GPU seguro para React 19 StrictMode
  shaders/skinSubsurfaceShader.ts     # Extensión GLSL PBR con Subsurface Scattering + normales
  components/scene/
    StudioCanvas.tsx                  # Canvas WebGL2 + EffectComposer (Bloom, SMAA, Vignette, ACES)
    CycloramaStudio.tsx               # Ciclorama infinito 360° blanco sin esquinas + sombra suave
    StudioLighting.tsx                # 4 presets, Key Light (Azimut/Elevación/Kelvin) + Lightformers
    CameraRig.tsx                     # OrbitControls con límites + 4 presets animados con GSAP
    HumanCharacter.tsx                # Personaje CC0 con 92 morphs, ojos 3 capas, parpadeo y cabello
    ProceduralHumanFallback.tsx       # Malla paramétrica procedural de respaldo con el mismo shader SSS
    CustomGlbCharacter.tsx            # Cargador de .GLB/.GLTF propios con autodetección de morphs
  components/ui/                      # HUD dark-glass translúcido en laterales (5 pestañas)
```

---

## 3. Cómo Levantar el Servidor Local

```bash
# 1. Instalar dependencias
npm install

# 2. Levantar servidor de desarrollo con HMR
npm run dev

# 3. Compilar verificación de producción (TypeScript + Vite)
npm run build
npm run preview
```

Abre la URL local mostrada en consola (por defecto `http://localhost:5173`) en un navegador moderno con **WebGL2** habilitado (Chrome, Edge, Firefox o Safari).

### Dónde colocar assets descargados manualmente
1. **Modelos humanos `.glb`/`.gltf`:** Puedes cargarlos directamente desde la app en `[Estudio e Iluminación] -> Cargar archivo .GLB / .GLTF propio`, o reemplazar los archivos en `public/assets/models/`. Si `base_body.glb` no existe, el estudio activa automáticamente la malla procedural de respaldo (`ProceduralHumanFallback`).
2. **Texturas PBR externas:** Colócalas en `public/assets/textures/` (la app ya genera mapas procedurales de poros, arrugas, pecas, micro-rugosidad e iris para funcionar de inmediato sin descargas previas).
3. **HDRIs de estudio:** Colócalos en `public/assets/hdri/`.
