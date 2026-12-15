import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { LIGHTING_PRESETS } from '../../types/character'
import { useStudioStore } from '../../store/useStudioStore'
import { kelvinToColor } from '../../utils/colorScience'

const KEY_RADIUS = 4.2
const SUBJECT_CENTER_Y = 1.15

export function StudioLighting() {
  const lightingPreset = useStudioStore((s) => s.studio.lightingPreset)
  const keyAzimuth = useStudioStore((s) => s.studio.keyAzimuth)
  const keyElevation = useStudioStore((s) => s.studio.keyElevation)
  const keyIntensity = useStudioStore((s) => s.studio.keyIntensity)
  const keyKelvin = useStudioStore((s) => s.studio.keyKelvin)
  const envIntensity = useStudioStore((s) => s.studio.envIntensity)
  const exposure = useStudioStore((s) => s.studio.exposure)

  const { gl, scene } = useThree()

  const keyLightRef = useRef<THREE.DirectionalLight>(null)
  const fillLightRef = useRef<THREE.DirectionalLight>(null)
  const rimLightRef = useRef<THREE.DirectionalLight>(null)
  const hemiLightRef = useRef<THREE.HemisphereLight>(null)

  const keyTarget = useMemo(() => {
    const obj = new THREE.Object3D()
    obj.position.set(0, SUBJECT_CENTER_Y, 0)
    return obj
  }, [])

  const targetKeyColor = useRef(new THREE.Color())
  const targetFillColor = useRef(new THREE.Color())
  const targetRimColor = useRef(new THREE.Color())
  const targetKeyPos = useRef(new THREE.Vector3())
  const targetFillPos = useRef(new THREE.Vector3())
  const targetRimPos = useRef(new THREE.Vector3())

  useEffect(() => {
    scene.add(keyTarget)
    return () => {
      scene.remove(keyTarget)
    }
  }, [keyTarget, scene])

  useEffect(() => {
    gl.toneMappingExposure = exposure
  }, [exposure, gl])

  useFrame((_, delta) => {
    const preset = LIGHTING_PRESETS[lightingPreset]
    const dampFactor = 1 - Math.exp(-delta * 8.0)

    // Convert spherical (azimuth, elevation) -> Cartesian key light coordinates
    const azRad = THREE.MathUtils.degToRad(keyAzimuth)
    const elRad = THREE.MathUtils.degToRad(keyElevation)
    const cosEl = Math.cos(elRad)
    targetKeyPos.current.set(
      Math.sin(azRad) * cosEl * KEY_RADIUS,
      SUBJECT_CENTER_Y + Math.sin(elRad) * KEY_RADIUS,
      Math.cos(azRad) * cosEl * KEY_RADIUS,
    )

    kelvinToColor(keyKelvin, targetKeyColor.current)
    targetFillColor.current.set(preset.fillColor)
    targetRimColor.current.set(preset.rimColor)

    if (keyLightRef.current) {
      keyLightRef.current.position.lerp(targetKeyPos.current, dampFactor)
      keyLightRef.current.color.lerp(targetKeyColor.current, dampFactor)
      keyLightRef.current.intensity = THREE.MathUtils.lerp(
        keyLightRef.current.intensity,
        keyIntensity,
        dampFactor,
      )
      keyLightRef.current.target = keyTarget
    }

    if (fillLightRef.current) {
      // Position Fill Light opposite the Key Light azimuth for balanced studio modeling
      const fillAz = azRad - Math.PI * 0.62
      targetFillPos.current.set(Math.sin(fillAz) * 3.8, 1.55, Math.cos(fillAz) * 3.8)
      fillLightRef.current.position.lerp(targetFillPos.current, dampFactor)
      fillLightRef.current.color.lerp(targetFillColor.current, dampFactor)
      fillLightRef.current.intensity = THREE.MathUtils.lerp(
        fillLightRef.current.intensity,
        preset.fillIntensity,
        dampFactor,
      )
    }

    if (rimLightRef.current) {
      // Position Rim / Hair Light behind the subject opposite key for sculptural edge separation
      const rimAz = azRad + Math.PI * 0.88
      targetRimPos.current.set(Math.sin(rimAz) * 3.2, 2.35, Math.cos(rimAz) * 3.2)
      rimLightRef.current.position.lerp(targetRimPos.current, dampFactor)
      rimLightRef.current.color.lerp(targetRimColor.current, dampFactor)
      rimLightRef.current.intensity = THREE.MathUtils.lerp(
        rimLightRef.current.intensity,
        preset.rimIntensity,
        dampFactor,
      )
    }

    if (hemiLightRef.current) {
      const targetHemi = lightingPreset === 'dramatic' ? 0.16 : lightingPreset === 'warm' ? 0.42 : 0.52
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(
        hemiLightRef.current.intensity,
        targetHemi,
        dampFactor,
      )
    }

    scene.environmentIntensity = THREE.MathUtils.lerp(
      scene.environmentIntensity ?? envIntensity,
      envIntensity,
      dampFactor,
    )
  })

  return (
    <group name="StudioLightingRig">
      {/* Soft ambient cyclorama bounce */}
      <hemisphereLight
        ref={hemiLightRef}
        args={['#f6f8ff', '#d9d5cf', 0.5]}
      />

      {/* Primary Key Light — shadow casting with tight frustum around human subject */}
      <directionalLight
        ref={keyLightRef}
        position={[2.4, 3.2, 3.0]}
        intensity={keyIntensity}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.00025}
        shadow-normalBias={0.018}
        shadow-radius={3.2}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
        shadow-camera-left={-1.6}
        shadow-camera-right={1.6}
        shadow-camera-top={2.4}
        shadow-camera-bottom={-0.8}
      />

      {/* Secondary Fill Softbox Light */}
      <directionalLight
        ref={fillLightRef}
        position={[-3.0, 1.55, 2.0]}
        intensity={LIGHTING_PRESETS.studio3pt.fillIntensity}
        color={LIGHTING_PRESETS.studio3pt.fillColor}
      />

      {/* Rim / Backlight — defines silhouette and activates dermal SSS rim translucency */}
      <directionalLight
        ref={rimLightRef}
        position={[-1.6, 2.4, -2.8]}
        intensity={LIGHTING_PRESETS.studio3pt.rimIntensity}
        color={LIGHTING_PRESETS.studio3pt.rimColor}
      />

      {/* Procedural HDRI-grade Photographic Softbox IBL Environment (re-bakes cleanly per preset) */}
      <Environment key={lightingPreset} resolution={128} frames={1} environmentIntensity={envIntensity}>
        {lightingPreset === 'studio3pt' && (
          <>
            {/* Overhead studio octabox */}
            <Lightformer form="rect" intensity={2.4} color="#ffffff" scale={[5, 5, 1]} position={[0, 5, 0.5]} rotation={[Math.PI / 2, 0, 0]} />
            {/* Main key softbox (produces clean studio eye catchlight) */}
            <Lightformer form="rect" intensity={3.8} color="#fff9f2" scale={[2.6, 3.6, 1]} position={[3.6, 2.2, 3.2]} target={[0, 1.4, 0]} />
            {/* Cool studio fill reflector */}
            <Lightformer form="rect" intensity={1.8} color="#dce9ff" scale={[3.4, 3.8, 1]} position={[-4.2, 1.6, 2.0]} target={[0, 1.2, 0]} />
            {/* Back strip rim */}
            <Lightformer form="rect" intensity={2.6} color="#f5f8ff" scale={[1.8, 4.5, 1]} position={[-1.8, 2.6, -4.0]} target={[0, 1.4, 0]} />
            {/* Cyclorama floor bounce */}
            <Lightformer form="ring" intensity={0.9} color="#eceef2" scale={[8, 8, 1]} position={[0, -3.5, 0]} rotation={[-Math.PI / 2, 0, 0]} />
          </>
        )}

        {lightingPreset === 'daylight' && (
          <>
            {/* Sky dome zenith */}
            <Lightformer form="ring" intensity={3.2} color="#cfe4ff" scale={[12, 12, 1]} position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]} />
            {/* Crisp sun disk */}
            <Lightformer form="circle" intensity={6.5} color="#fffcf5" scale={[2.2, 2.2, 1]} position={[-3.2, 4.8, 3.6]} target={[0, 1.3, 0]} />
            {/* Horizon daylight fill */}
            <Lightformer form="rect" intensity={2.1} color="#e6f0ff" scale={[10, 3.2, 1]} position={[4.5, 1.8, 1.5]} target={[0, 1.2, 0]} />
            {/* Neutral white floor reflection */}
            <Lightformer form="rect" intensity={1.1} color="#f2f1ed" scale={[10, 10, 1]} position={[0, -3.5, 0]} rotation={[-Math.PI / 2, 0, 0]} />
          </>
        )}

        {lightingPreset === 'dramatic' && (
          <>
            {/* Tight directional Fresnel key */}
            <Lightformer form="rect" intensity={4.8} color="#fff2e0" scale={[1.2, 2.4, 1]} position={[4.2, 2.3, 1.4]} target={[0, 1.45, 0]} />
            {/* Cold subtle shadow fill */}
            <Lightformer form="rect" intensity={0.45} color="#587099" scale={[4, 3, 1]} position={[-4.5, 1.2, 1.8]} target={[0, 1.2, 0]} />
            {/* Razor edge hair/jaw rim */}
            <Lightformer form="rect" intensity={5.2} color="#d6e7ff" scale={[1.1, 4.2, 1]} position={[-2.2, 2.6, -3.6]} target={[0, 1.4, 0]} />
          </>
        )}

        {lightingPreset === 'warm' && (
          <>
            {/* Golden hour tungsten key softbox */}
            <Lightformer form="rect" intensity={4.4} color="#ffd09b" scale={[3.0, 3.2, 1]} position={[-3.8, 1.9, 2.8]} target={[0, 1.35, 0]} />
            {/* Soft warm-neutral ceiling bounce */}
            <Lightformer form="rect" intensity={1.5} color="#f6e7d8" scale={[6, 6, 1]} position={[0, 5.2, 0]} rotation={[Math.PI / 2, 0, 0]} />
            {/* Cool amber complement fill */}
            <Lightformer form="rect" intensity={0.95} color="#d7dce8" scale={[3.2, 3.2, 1]} position={[4.2, 1.6, 1.6]} target={[0, 1.2, 0]} />
            {/* Warm rim glow */}
            <Lightformer form="rect" intensity={3.2} color="#ffba7a" scale={[2.2, 3.8, 1]} position={[2.2, 2.2, -3.6]} target={[0, 1.4, 0]} />
          </>
        )}
      </Environment>
    </group>
  )
}
