import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { useStudioStore } from '../../store/useStudioStore'
import { useOfficialGLTF } from '../../utils/useOfficialGLTF'

interface CustomGlbCharacterProps {
  url: string
}

/**
 * Loads any external user-provided .glb/.gltf human model (MakeHuman, MPFB2, Ready Player Me,
 * Blender Human Base Meshes, etc.), normalizes stature onto the studio floor at Y=0,
 * auto-discovers all Morph Targets (Blendshapes), and connects them live to the inspector UI.
 */
export function CustomGlbCharacter({ url }: CustomGlbCharacterProps) {
  const gltf = useOfficialGLTF(url)
  const wireframe = useStudioStore((s) => s.studio.wireframe)
  const setCustomMorphNames = useStudioStore((s) => s.setCustomMorphNames)

  const { sceneClone, meshes, morphNames, transform } = useMemo(() => {
    const cloned = cloneSkeleton(gltf.scene)
    const meshList: THREE.Mesh[] = []
    const morphSet = new Set<string>()

    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh
        mesh.castShadow = true
        mesh.receiveShadow = true
        mesh.frustumCulled = false
        meshList.push(mesh)

        if (mesh.morphTargetDictionary) {
          for (const key of Object.keys(mesh.morphTargetDictionary)) {
            morphSet.add(key)
          }
        }
      }
    })

    // Normalize bounding box to realistic studio stature (~1.72m) anchored on floor Y=0
    const box = new THREE.Box3().setFromObject(cloned)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)

    const scale = size.y > 0.001 ? 1.72 / size.y : 1
    const offsetX = -center.x * scale
    const offsetY = -box.min.y * scale
    const offsetZ = -center.z * scale

    return {
      sceneClone: cloned,
      meshes: meshList,
      morphNames: Array.from(morphSet).sort(),
      transform: {
        scale,
        position: [offsetX, offsetY, offsetZ] as [number, number, number],
      },
    }
  }, [gltf.scene])

  useEffect(() => {
    setCustomMorphNames(morphNames)
  }, [morphNames, setCustomMorphNames])

  useEffect(() => {
    for (const mesh of meshes) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      for (const m of mats) {
        if ('wireframe' in m) {
          ;(m as THREE.MeshStandardMaterial).wireframe = wireframe
        }
      }
    }
  }, [meshes, wireframe])

  useFrame((_, delta) => {
    const values = useStudioStore.getState().customMorphValues
    const alpha = 1 - Math.exp(-delta * 14)

    for (let i = 0; i < meshes.length; i++) {
      const mesh = meshes[i]
      const dict = mesh.morphTargetDictionary
      const infl = mesh.morphTargetInfluences
      if (!dict || !infl) continue

      for (const [name, target] of Object.entries(values)) {
        const idx = dict[name]
        if (idx !== undefined) {
          infl[idx] = THREE.MathUtils.lerp(infl[idx], target, alpha)
        }
      }
    }
  })

  return (
    <group
      name="CustomImportedHuman"
      position={transform.position}
      scale={transform.scale}
    >
      <primitive object={sceneClone} />
    </group>
  )
}
