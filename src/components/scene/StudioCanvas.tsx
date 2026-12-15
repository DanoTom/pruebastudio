import React, { Component, Suspense, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, useProgress } from '@react-three/drei'
import { Bloom, EffectComposer, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { SMAAPreset, ToneMappingMode } from 'postprocessing'
import { useStudioStore } from '../../store/useStudioStore'
import { CycloramaStudio } from './CycloramaStudio'
import { StudioLighting } from './StudioLighting'
import { CameraRig } from './CameraRig'
import { HumanCharacter } from './HumanCharacter'
import { ProceduralHumanFallback } from './ProceduralHumanFallback'
import { CustomGlbCharacter } from './CustomGlbCharacter'
import { captureHighResStudioPhoto, exportSubjectAsGlb } from '../../utils/exportTools'
import { registerStudioActions } from '../../utils/studioActions'

interface ModelBoundaryProps {
  children: React.ReactNode
  onFallback: () => void
  fallback: React.ReactNode
}

interface ModelBoundaryState {
  hasError: boolean
}

class ModelErrorBoundary extends Component<ModelBoundaryProps, ModelBoundaryState> {
  state: ModelBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ModelBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: unknown) {
    console.warn('[AURA Studio] Asset GLB unavailable, activating procedural human fallback:', error)
    this.props.onFallback()
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

interface WebGLBoundaryState {
  error: Error | null
}

class WebGLErrorBoundary extends Component<{ children: React.ReactNode }, WebGLBoundaryState> {
  state: WebGLBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): WebGLBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.error('[AURA Studio] WebGL Renderer error:', error)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="fixed inset-0 z-0 flex items-center justify-center bg-gradient-to-b from-[#f0f2f5] via-[#e7eaef] to-[#dadde4]">
          <div className="studio-glass max-w-md rounded-2xl p-6 text-center space-y-2.5">
            <p className="font-display text-sm font-semibold text-[#dfba7a] uppercase tracking-wider">
              Contexto WebGL2 No Disponible
            </p>
            <p className="text-xs text-[#c7cad3] leading-relaxed">
              Este navegador no pudo inicializar un contexto WebGL2 activo. Habilita la aceleración
              por hardware o abre el proyecto en Chrome/Edge/Firefox con soporte WebGL2.
            </p>
            <p className="font-mono-tech text-[10.5px] text-[#8f93a0]">
              {this.state.error.message}
            </p>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

function StudioLoaderIndicator() {
  const { progress } = useProgress()
  return (
    <Html center>
      <div className="studio-glass-pill px-4 py-2.5 rounded-full flex items-center gap-3 whitespace-nowrap">
        <span className="w-2 h-2 rounded-full bg-[#dfba7a] animate-pulse" />
        <span className="text-[11px] font-medium tracking-wider uppercase text-[#f2f1ee]">
          Cargando malla 3D
        </span>
        <span className="font-mono-tech text-[11px] text-[#dfba7a]">
          {Math.round(progress)}%
        </span>
      </div>
    </Html>
  )
}

function SubjectStage() {
  const subjectGroupRef = useRef<THREE.Group>(null)
  const modelMode = useStudioStore((s) => s.modelMode)
  const customGlbUrl = useStudioStore((s) => s.customGlbUrl)
  const setCc0Available = useStudioStore((s) => s.setCc0Available)
  const showToast = useStudioStore((s) => s.showToast)

  const { gl } = useThree()

  useEffect(() => {
    registerStudioActions({
      exportGlb: async () => {
        if (!subjectGroupRef.current) return
        showToast('Compilando personaje en formato .GLB binario...')
        try {
          await exportSubjectAsGlb(subjectGroupRef.current, 'aura-human-character.glb')
          showToast('Modelo exportado correctamente (.GLB)')
        } catch (err) {
          console.error('[AURA Studio] GLB export failed:', err)
          showToast('Error al exportar el modelo .GLB')
        }
      },
      capturePhoto: () => {
        captureHighResStudioPhoto(gl, 'aura-studio-portrait.png')
        showToast('Fotografía de estudio capturada en alta resolución (.PNG)')
      },
    })
    return () => registerStudioActions(null)
  }, [gl, showToast])

  useFrame((_, delta) => {
    const group = subjectGroupRef.current
    if (!group) return
    const turntable = useStudioStore.getState().studio.turntable
    if (turntable) {
      group.rotation.y += delta * 0.34
    } else if (Math.abs(group.rotation.y) > 0.0005) {
      const normalized = ((group.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI
      group.rotation.y = THREE.MathUtils.damp(normalized, 0, 4.5, delta)
    }
  })

  return (
    <group ref={subjectGroupRef} name="StudioSubjectRoot">
      {modelMode === 'procedural' && <ProceduralHumanFallback />}

      {modelMode === 'cc0_makehuman' && (
        <ModelErrorBoundary
          onFallback={() => setCc0Available(false)}
          fallback={<ProceduralHumanFallback />}
        >
          <Suspense fallback={<StudioLoaderIndicator />}>
            <HumanCharacter />
          </Suspense>
        </ModelErrorBoundary>
      )}

      {modelMode === 'custom_glb' && customGlbUrl && (
        <ModelErrorBoundary
          onFallback={() => {
            showToast('No se pudo leer el archivo GLB seleccionado; volviendo al respaldo.')
            useStudioStore.getState().clearCustomGlb()
          }}
          fallback={<ProceduralHumanFallback />}
        >
          <Suspense fallback={<StudioLoaderIndicator />}>
            <CustomGlbCharacter key={customGlbUrl} url={customGlbUrl} />
          </Suspense>
        </ModelErrorBoundary>
      )}
    </group>
  )
}

function PostProcessingStack() {
  const bloomIntensity = useStudioStore((s) => s.studio.bloomIntensity)
  const lightingPreset = useStudioStore((s) => s.studio.lightingPreset)
  const vignetteDarkness = lightingPreset === 'dramatic' ? 0.38 : 0.18

  return (
    <EffectComposer multisampling={0} frameBufferType={THREE.HalfFloatType}>
      <Bloom
        mipmapBlur
        levels={4}
        luminanceThreshold={1.08}
        luminanceSmoothing={0.28}
        intensity={bloomIntensity}
      />
      <Vignette eskil={false} offset={0.28} darkness={vignetteDarkness} />
      <SMAA preset={SMAAPreset.MEDIUM} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}

export function StudioCanvas() {
  return (
    <WebGLErrorBoundary>
      <div className="fixed inset-0 z-0 select-none">
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [0, 1.02, 3.45], fov: 35, near: 0.05, far: 45 }}
          gl={{
            antialias: false,
            alpha: true,
            preserveDrawingBuffer: true,
            failIfMajorPerformanceCaveat: false,
            powerPreference: 'default',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
          }}
        >
          <CycloramaStudio />
          <StudioLighting />
          <SubjectStage />
          <CameraRig />
          <PostProcessingStack />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  )
}
