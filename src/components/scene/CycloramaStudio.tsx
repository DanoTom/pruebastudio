import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { LIGHTING_PRESETS } from '../../types/character'
import { useStudioStore } from '../../store/useStudioStore'
import { useStrictDisposable } from '../../utils/useStrictDisposable'

function createInfinityCycloramaGeometry(): THREE.BufferGeometry {
  const flatRadius = 3.2
  const curveRadius = 3.4
  const wallHeight = 9.0
  const curveSegments = 24
  const radialSegments = 64

  const profile: THREE.Vector2[] = []

  const floorSteps = 6
  for (let i = 0; i <= floorSteps; i++) {
    const r = (i / floorSteps) * flatRadius
    profile.push(new THREE.Vector2(r, 0))
  }

  for (let i = 1; i <= curveSegments; i++) {
    const theta = (i / curveSegments) * (Math.PI / 2)
    const r = flatRadius + Math.sin(theta) * curveRadius
    const y = curveRadius - Math.cos(theta) * curveRadius
    profile.push(new THREE.Vector2(r, y))
  }

  profile.push(new THREE.Vector2(flatRadius + curveRadius, curveRadius + wallHeight))

  const geom = new THREE.LatheGeometry(profile, radialSegments)
  const index = geom.getIndex()
  if (index) {
    const arr = index.array as Uint16Array | Uint32Array
    for (let i = 0; i < arr.length; i += 3) {
      const tmp = arr[i + 1]
      arr[i + 1] = arr[i + 2]
      arr[i + 2] = tmp
    }
    index.needsUpdate = true
  }
  geom.computeVertexNormals()
  return geom
}

function createContactShadowTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const c = size / 2

  ctx.clearRect(0, 0, size, size)

  const broad = ctx.createRadialGradient(c, c, size * 0.04, c, c, size * 0.46)
  broad.addColorStop(0, 'rgba(18, 22, 30, 0.28)')
  broad.addColorStop(0.52, 'rgba(18, 22, 30, 0.11)')
  broad.addColorStop(1, 'rgba(18, 22, 30, 0)')
  ctx.fillStyle = broad
  ctx.fillRect(0, 0, size, size)

  const drawFootLobe = (cx: number, cy: number) => {
    const g = ctx.createRadialGradient(cx, cy, size * 0.01, cx, cy, size * 0.14)
    g.addColorStop(0, 'rgba(12, 15, 22, 0.38)')
    g.addColorStop(0.6, 'rgba(12, 15, 22, 0.12)')
    g.addColorStop(1, 'rgba(12, 15, 22, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(cx, cy, size * 0.12, size * 0.17, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  drawFootLobe(c - size * 0.11, c + size * 0.02)
  drawFootLobe(c + size * 0.11, c + size * 0.02)

  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

export function CycloramaStudio() {
  const lightingPreset = useStudioStore((s) => s.studio.lightingPreset)
  const { scene } = useThree()

  const resources = useStrictDisposable(
    () => ({
      cycGeom: createInfinityCycloramaGeometry(),
      contactTex: createContactShadowTexture(256),
    }),
    (res) => {
      res.cycGeom.dispose()
      res.contactTex.dispose()
    },
    [],
  )

  const matRef = useRef<THREE.MeshStandardMaterial>(null)
  const bgColorRef = useRef(new THREE.Color(LIGHTING_PRESETS.studio3pt.backgroundColor))
  const targetBgRef = useRef(new THREE.Color(LIGHTING_PRESETS.studio3pt.backgroundColor))
  const targetCycRef = useRef(new THREE.Color(LIGHTING_PRESETS.studio3pt.cycloramaTint))

  useEffect(() => {
    const cfg = LIGHTING_PRESETS[lightingPreset]
    targetBgRef.current.set(cfg.backgroundColor)
    targetCycRef.current.set(cfg.cycloramaTint)
  }, [lightingPreset])

  useEffect(() => {
    scene.background = bgColorRef.current
    scene.fog = new THREE.Fog(bgColorRef.current.getHex(), 6.8, 16.5)
    return () => {
      scene.fog = null
    }
  }, [scene])

  useFrame((_, delta) => {
    const step = 1 - Math.exp(-delta * 5.5)
    bgColorRef.current.lerp(targetBgRef.current, step)
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(bgColorRef.current)
    }
    if (matRef.current) {
      matRef.current.color.lerp(targetCycRef.current, step)
    }
  })

  if (!resources) return null

  return (
    <group name="StudioCyclorama">
      <mesh geometry={resources.cycGeom} receiveShadow position={[0, -0.001, 0]}>
        <meshStandardMaterial
          ref={matRef}
          color={LIGHTING_PRESETS.studio3pt.cycloramaTint}
          roughness={0.93}
          metalness={0.0}
          envMapIntensity={0.42}
        />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0.02]}>
        <planeGeometry args={[1.25, 1.25]} />
        <meshBasicMaterial
          map={resources.contactTex}
          transparent
          opacity={0.95}
          depthWrite={false}
        />
      </mesh>
    </group>
  )
}
