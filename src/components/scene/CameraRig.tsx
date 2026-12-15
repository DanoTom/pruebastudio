import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import gsap from 'gsap'
import { CAMERA_PRESETS } from '../../types/character'
import { useStudioStore } from '../../store/useStudioStore'

export function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const activeTweenRef = useRef<gsap.core.Timeline | null>(null)

  const cameraPreset = useStudioStore((s) => s.cameraPreset)
  const cameraTrigger = useStudioStore((s) => s.cameraTrigger)
  const heightSlider = useStudioStore((s) => s.body.height)
  const buildSlider = useStudioStore((s) => s.body.build)

  const { camera } = useThree()

  // Smoothly animate camera + target + FOV via GSAP whenever a camera preset is triggered
  useEffect(() => {
    const controls = controlsRef.current
    if (!controls) return

    const preset = CAMERA_PRESETS[cameraPreset]
    // Shift portrait/profile/eyes framing subtly with stature so head stays centered
    const heightOffset =
      cameraPreset === 'full'
        ? heightSlider * 0.04
        : heightSlider * 0.095 + buildSlider * 0.025

    const targetPos = new THREE.Vector3(
      preset.position[0],
      preset.position[1] + heightOffset,
      preset.position[2],
    )
    const targetLook = new THREE.Vector3(
      preset.target[0],
      preset.target[1] + heightOffset,
      preset.target[2],
    )

    if (activeTweenRef.current) {
      activeTweenRef.current.kill()
      activeTweenRef.current = null
    }

    const persp = camera as THREE.PerspectiveCamera
    const tl = gsap.timeline({
      defaults: { duration: 1.05, ease: 'power3.inOut' },
      onUpdate: () => {
        controls.update()
        if (persp.isPerspectiveCamera) {
          persp.updateProjectionMatrix()
        }
      },
      onComplete: () => {
        activeTweenRef.current = null
      },
    })

    tl.to(camera.position, { x: targetPos.x, y: targetPos.y, z: targetPos.z }, 0)
    tl.to(controls.target, { x: targetLook.x, y: targetLook.y, z: targetLook.z }, 0)
    if (persp.isPerspectiveCamera) {
      tl.to(persp, { fov: preset.fov }, 0)
    }

    activeTweenRef.current = tl

    return () => {
      tl.kill()
    }
    // Intentionally triggers animation only on preset selection / re-trigger
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraPreset, cameraTrigger, camera])

  // Cancel active camera tween immediately if user manually orbits or zooms
  useEffect(() => {
    const controls = controlsRef.current
    if (!controls) return
    const onStart = () => {
      if (activeTweenRef.current) {
        activeTweenRef.current.kill()
        activeTweenRef.current = null
      }
    }
    controls.addEventListener('start', onStart)
    return () => {
      controls.removeEventListener('start', onStart)
    }
  }, [])

  // Prevent panning target beneath the studio floor or too far off-center
  useFrame(() => {
    const controls = controlsRef.current
    if (!controls) return
    controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.18, 1.95)
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, -0.75, 0.75)
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, -0.75, 0.75)
    if (camera.position.y < 0.14) {
      camera.position.y = 0.14
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.075}
      rotateSpeed={0.72}
      zoomSpeed={0.85}
      panSpeed={0.65}
      minDistance={0.34}
      maxDistance={4.8}
      minPolarAngle={0.18}
      maxPolarAngle={Math.PI * 0.492}
      target={[0, 0.86, 0]}
    />
  )
}
