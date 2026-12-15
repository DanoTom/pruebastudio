import { Suspense, useCallback, useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { HAIR_CATALOG } from '../../types/character'
import { useStudioStore } from '../../store/useStudioStore'
import { createProceduralSkinTexturePack } from '../../utils/proceduralTextures'
import {
  createSkinSubsurfaceMaterial,
  type EnhancedSkinMaterial,
  updateSkinMaterial,
} from '../../shaders/skinSubsurfaceShader'
import {
  applyMorphWeightsToMeshes,
  applyWorldOffsetToBone,
  bindAccessoryToBodySkeleton,
  type BoneRestCache,
  captureBoneRestState,
  computeMorphWeights,
} from '../../utils/morphEngine'
import { useStrictDisposable } from '../../utils/useStrictDisposable'
import { publicAssetUrl } from '../../utils/assetUrl'

const BASE_BODY_URL = publicAssetUrl('assets/models/base_body.glb')
const TSHIRT_URL = publicAssetUrl('assets/models/clothing_tshirt.glb')
const SHORTS_URL = publicAssetUrl('assets/models/clothing_shorts.glb')
const DEFAULT_HAIR_URL = publicAssetUrl('assets/models/hair_short02.glb')

useGLTF.preload(BASE_BODY_URL)
useGLTF.preload(DEFAULT_HAIR_URL)
useGLTF.preload(TSHIRT_URL)
useGLTF.preload(SHORTS_URL)

interface AccessorySlotProps {
  url: string
  bodyBonesByName: Map<string, THREE.Bone>
  bodyBindMatrix: THREE.Matrix4
  kind: 'hair' | 'garment'
  colorHex: string
  roughness: number
  wireframe: boolean
  registerMeshes: (key: string, meshes: THREE.Mesh[]) => void
  slotKey: string
}

function RiggedAccessorySlot({
  url,
  bodyBonesByName,
  bodyBindMatrix,
  kind,
  colorHex,
  roughness,
  wireframe,
  registerMeshes,
  slotKey,
}: AccessorySlotProps) {
  const gltf = useGLTF(url)

  const bundle = useStrictDisposable(
    () => {
      const cloned = cloneSkeleton(gltf.scene)
      const foundMeshes: THREE.Mesh[] = []
      const mats: THREE.MeshPhysicalMaterial[] = []

      cloned.traverse((obj) => {
        if (!(obj as THREE.Mesh).isMesh) return
        const mesh = obj as THREE.Mesh
        mesh.castShadow = true
        mesh.receiveShadow = true
        mesh.frustumCulled = false

        if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
          bindAccessoryToBodySkeleton(
            mesh as THREE.SkinnedMesh,
            bodyBonesByName,
            bodyBindMatrix,
          )
        }

        const orig = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
        const std = orig as THREE.MeshStandardMaterial

        if (kind === 'hair') {
          const hairMat = new THREE.MeshPhysicalMaterial({
            name: `Hair_${slotKey}`,
            map: std?.map ?? null,
            normalMap: std?.normalMap ?? null,
            color: new THREE.Color(colorHex).multiplyScalar(1.18),
            roughness,
            metalness: 0.0,
            alphaTest: 0.36,
            transparent: false,
            side: THREE.DoubleSide,
            sheen: 0.62,
            sheenRoughness: 0.44,
            sheenColor: new THREE.Color(colorHex).lerp(new THREE.Color('#fff5e8'), 0.35),
            envMapIntensity: 0.9,
            wireframe,
          })
          mesh.material = hairMat
          mats.push(hairMat)
        } else {
          const clothMat = new THREE.MeshPhysicalMaterial({
            name: `Garment_${slotKey}`,
            map: std?.map ?? null,
            normalMap: std?.normalMap ?? null,
            normalScale: new THREE.Vector2(0.85, 0.85),
            color: new THREE.Color(colorHex).multiplyScalar(1.22),
            roughness: 0.86,
            metalness: 0.0,
            sheen: 0.42,
            sheenRoughness: 0.84,
            sheenColor: new THREE.Color(colorHex).lerp(new THREE.Color('#ffffff'), 0.25),
            side: THREE.DoubleSide,
            envMapIntensity: 0.55,
            wireframe,
          })
          mesh.material = clothMat
          mats.push(clothMat)
        }

        foundMeshes.push(mesh)
      })

      return { clonedScene: cloned, meshes: foundMeshes, createdMaterials: mats }
    },
    (res) => {
      for (const mat of res.createdMaterials) {
        mat.dispose()
      }
    },
    [gltf.scene, bodyBonesByName, bodyBindMatrix, kind, slotKey],
  )

  useEffect(() => {
    if (!bundle) return
    registerMeshes(slotKey, bundle.meshes)
    return () => {
      registerMeshes(slotKey, [])
    }
  }, [bundle, registerMeshes, slotKey])

  useEffect(() => {
    if (!bundle) return
    const baseCol = new THREE.Color(colorHex)
    const sheenCol = baseCol.clone().lerp(new THREE.Color('#fff4e4'), kind === 'hair' ? 0.35 : 0.25)

    for (const phys of bundle.createdMaterials) {
      if (kind === 'hair') {
        phys.color.copy(baseCol).multiplyScalar(1.18)
        phys.roughness = roughness
      } else {
        phys.color.copy(baseCol).multiplyScalar(1.22)
      }
      phys.sheenColor.copy(sheenCol)
      phys.wireframe = wireframe
    }
  }, [bundle, colorHex, kind, roughness, wireframe])

  if (!bundle) return null
  return <primitive object={bundle.clonedScene} />
}

export function HumanCharacter() {
  const gltf = useGLTF(BASE_BODY_URL)

  const skinState = useStudioStore((s) => s.skin)
  const eyesHair = useStudioStore((s) => s.eyesHair)
  const wireframe = useStudioStore((s) => s.studio.wireframe)

  const accessoryMeshMapRef = useRef<Map<string, THREE.Mesh[]>>(new Map())

  const registerAccessoryMeshes = useCallback((key: string, meshes: THREE.Mesh[]) => {
    if (meshes.length === 0) {
      accessoryMeshMapRef.current.delete(key)
    } else {
      accessoryMeshMapRef.current.set(key, meshes)
    }
  }, [])

  const rigBundle = useStrictDisposable(
    () => {
      const texturePack = createProceduralSkinTexturePack()
      const cloned = cloneSkeleton(gltf.scene)
      const bodyMeshes: THREE.Mesh[] = []
      const createdMaterials: THREE.Material[] = []

      let skinMat: EnhancedSkinMaterial | null = null
      let irisMat: THREE.MeshPhysicalMaterial | null = null
      let corneaMat: THREE.MeshPhysicalMaterial | null = null
      let scleraMat: THREE.MeshPhysicalMaterial | null = null
      let eyebrowMat: THREE.MeshPhysicalMaterial | null = null
      let eyelashMat: THREE.MeshPhysicalMaterial | null = null

      let primarySkeleton: THREE.Skeleton | null = null
      let primaryBindMatrix = new THREE.Matrix4()

      cloned.traverse((obj) => {
        if (!(obj as THREE.Mesh).isMesh) return
        const mesh = obj as THREE.Mesh
        mesh.castShadow = true
        mesh.receiveShadow = true
        mesh.frustumCulled = false
        bodyMeshes.push(mesh)

        if ((mesh as THREE.SkinnedMesh).isSkinnedMesh && !primarySkeleton) {
          const skinned = mesh as THREE.SkinnedMesh
          primarySkeleton = skinned.skeleton
          primaryBindMatrix = skinned.bindMatrix.clone()
        }

        const orig = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
        const std = orig as THREE.MeshStandardMaterial
        const matName = (std?.name || '').toLowerCase()

        if (matName === 'skin') {
          skinMat = createSkinSubsurfaceMaterial({
            baseMap: std?.map ?? null,
            baseNormalMap: std?.normalMap ?? null,
            textures: texturePack,
            isProceduralMesh: false,
          })
          mesh.material = skinMat
          createdMaterials.push(skinMat)
        } else if (matName === 'iris') {
          irisMat = new THREE.MeshPhysicalMaterial({
            name: 'Eye_Iris_PBR',
            map: std?.map ?? null,
            color: new THREE.Color('#48684b').multiplyScalar(1.45),
            roughness: 0.16,
            metalness: 0.0,
            clearcoat: 0.55,
            clearcoatRoughness: 0.1,
            envMapIntensity: 0.8,
          })
          mesh.material = irisMat
          createdMaterials.push(irisMat)
        } else if (matName === 'cornea') {
          corneaMat = new THREE.MeshPhysicalMaterial({
            name: 'Eye_Cornea_TearFilm',
            color: new THREE.Color('#ffffff'),
            transparent: true,
            opacity: 0.15,
            roughness: 0.015,
            metalness: 0.0,
            ior: 1.38,
            reflectivity: 1.0,
            clearcoat: 1.0,
            clearcoatRoughness: 0.015,
            depthWrite: false,
            envMapIntensity: 1.65,
          })
          mesh.castShadow = false
          mesh.material = corneaMat
          createdMaterials.push(corneaMat)
        } else if (matName === 'eye') {
          scleraMat = new THREE.MeshPhysicalMaterial({
            name: 'Eye_Sclera_PBR',
            map: std?.map ?? null,
            color: new THREE.Color('#f7f2ec'),
            roughness: 0.22,
            metalness: 0.0,
            clearcoat: 0.85,
            clearcoatRoughness: 0.06,
            envMapIntensity: 0.9,
          })
          mesh.material = scleraMat
          createdMaterials.push(scleraMat)
        } else if (matName === 'eyebrow') {
          eyebrowMat = new THREE.MeshPhysicalMaterial({
            name: 'Eyebrow_Cards',
            map: std?.map ?? null,
            color: new THREE.Color('#38251a'),
            roughness: 0.62,
            alphaTest: 0.34,
            transparent: false,
            side: THREE.DoubleSide,
            sheen: 0.35,
          })
          mesh.castShadow = false
          mesh.material = eyebrowMat
          createdMaterials.push(eyebrowMat)
        } else if (matName === 'eyelash') {
          eyelashMat = new THREE.MeshPhysicalMaterial({
            name: 'Eyelash_Cards',
            map: std?.map ?? null,
            color: new THREE.Color('#191311'),
            roughness: 0.55,
            alphaTest: 0.32,
            transparent: false,
            side: THREE.DoubleSide,
          })
          mesh.castShadow = false
          mesh.material = eyelashMat
          createdMaterials.push(eyelashMat)
        } else if (matName === 'teeth' || matName === 'tongue') {
          const oralMat = new THREE.MeshPhysicalMaterial({
            name: std?.name || 'Oral_PBR',
            map: std?.map ?? null,
            roughness: matName === 'teeth' ? 0.24 : 0.42,
            clearcoat: 0.7,
            clearcoatRoughness: 0.14,
            side: THREE.DoubleSide,
          })
          mesh.material = oralMat
          createdMaterials.push(oralMat)
        }
      })

      const bonesByName = new Map<string, THREE.Bone>()
      let boneRestMap = new Map<string, BoneRestCache>()
      if (primarySkeleton) {
        const skel = primarySkeleton as THREE.Skeleton
        for (const bone of skel.bones) {
          bonesByName.set(bone.name, bone)
        }
        boneRestMap = captureBoneRestState(skel)
      }

      // Immediately synchronize initial skin & eye params so first frame renders with exact values
      const initState = useStudioStore.getState()
      if (skinMat) {
        updateSkinMaterial(skinMat, initState.skin, initState.studio.wireframe)
      }

      return {
        texturePack,
        clonedScene: cloned,
        bodyMeshes,
        createdMaterials,
        skinMat: skinMat as EnhancedSkinMaterial | null,
        irisMat: irisMat as THREE.MeshPhysicalMaterial | null,
        corneaMat: corneaMat as THREE.MeshPhysicalMaterial | null,
        scleraMat: scleraMat as THREE.MeshPhysicalMaterial | null,
        eyebrowMat: eyebrowMat as THREE.MeshPhysicalMaterial | null,
        eyelashMat: eyelashMat as THREE.MeshPhysicalMaterial | null,
        bonesByName,
        primaryBindMatrix,
        boneRestMap,
      }
    },
    (res) => {
      for (const mat of res.createdMaterials) {
        mat.dispose()
      }
      res.texturePack.dispose()
    },
    [gltf.scene],
  )

  useEffect(() => {
    if (rigBundle?.skinMat) {
      updateSkinMaterial(rigBundle.skinMat, skinState, wireframe)
    }
  }, [rigBundle, skinState, wireframe])

  useEffect(() => {
    if (!rigBundle) return
    const irisBase = new THREE.Color(eyesHair.irisColor)
    if (rigBundle.irisMat) {
      const gain = THREE.MathUtils.lerp(1.15, 1.85, eyesHair.irisDepth)
      rigBundle.irisMat.color.copy(irisBase).multiplyScalar(gain)
      rigBundle.irisMat.roughness = THREE.MathUtils.lerp(0.32, 0.08, eyesHair.irisDepth)
      rigBundle.irisMat.clearcoat = THREE.MathUtils.lerp(0.25, 0.9, eyesHair.irisDepth)
      rigBundle.irisMat.wireframe = wireframe
    }
    if (rigBundle.corneaMat) {
      rigBundle.corneaMat.opacity = THREE.MathUtils.lerp(0.08, 0.22, eyesHair.irisDepth)
      rigBundle.corneaMat.envMapIntensity = THREE.MathUtils.lerp(1.0, 2.0, eyesHair.irisDepth)
      rigBundle.corneaMat.wireframe = wireframe
    }
    if (rigBundle.scleraMat) {
      rigBundle.scleraMat.wireframe = wireframe
    }

    const hairCol = new THREE.Color(eyesHair.hairColor)
    if (rigBundle.eyebrowMat) {
      rigBundle.eyebrowMat.color.copy(hairCol).multiplyScalar(0.76)
      rigBundle.eyebrowMat.wireframe = wireframe
    }
    if (rigBundle.eyelashMat) {
      rigBundle.eyelashMat.color.copy(hairCol).lerp(new THREE.Color('#120e0d'), 0.72)
      rigBundle.eyelashMat.wireframe = wireframe
    }
  }, [eyesHair.hairColor, eyesHair.irisColor, eyesHair.irisDepth, rigBundle, wireframe])

  const blinkTimerRef = useRef({ nextBlinkAt: 2.6, blinkProgress: -1 })
  const tempQuatRef = useRef(new THREE.Quaternion())
  const tempEulerRef = useRef(new THREE.Euler())

  useFrame((state, delta) => {
    if (!rigBundle) return
    const t = state.clock.elapsedTime
    const { body, face } = useStudioStore.getState()

    const bt = blinkTimerRef.current
    let blinkWeight = 0
    if (bt.blinkProgress < 0) {
      if (t >= bt.nextBlinkAt) {
        bt.blinkProgress = 0
      }
    } else {
      bt.blinkProgress += delta / 0.165
      if (bt.blinkProgress >= 1) {
        bt.blinkProgress = -1
        bt.nextBlinkAt = t + 3.2 + Math.random() * 3.4
      } else {
        blinkWeight = Math.sin(bt.blinkProgress * Math.PI)
      }
    }

    const lookX = Math.sin(t * 0.43) * 0.06 + Math.sin(t * 1.17) * 0.025
    const lookY = Math.cos(t * 0.31) * 0.035

    const weights = computeMorphWeights(body, face, blinkWeight, lookX, lookY)
    const smoothAlpha = 1 - Math.exp(-delta * 14)

    applyMorphWeightsToMeshes(rigBundle.bodyMeshes, weights, smoothAlpha)
    for (const accMeshes of accessoryMeshMapRef.current.values()) {
      applyMorphWeightsToMeshes(accMeshes, weights, smoothAlpha)
    }

    const spine02 = rigBundle.boneRestMap.get('spine_02')
    const neck = rigBundle.boneRestMap.get('neck_01')
    const head = rigBundle.boneRestMap.get('head')
    const clavL = rigBundle.boneRestMap.get('clavicle_l')
    const clavR = rigBundle.boneRestMap.get('clavicle_r')

    const breath = Math.sin(t * 1.45) * 0.012
    if (spine02) {
      tempEulerRef.current.set(breath, 0, 0)
      tempQuatRef.current.setFromEuler(tempEulerRef.current)
      spine02.bone.quaternion.copy(spine02.restQuaternion).multiply(tempQuatRef.current)
    }
    if (neck) {
      tempEulerRef.current.set(-breath * 0.5, Math.sin(t * 0.37) * 0.018, 0)
      tempQuatRef.current.setFromEuler(tempEulerRef.current)
      neck.bone.quaternion.copy(neck.restQuaternion).multiply(tempQuatRef.current)
    }
    if (head) {
      tempEulerRef.current.set(Math.cos(t * 0.29) * 0.01, Math.sin(t * 0.41) * 0.024, 0)
      tempQuatRef.current.setFromEuler(tempEulerRef.current)
      head.bone.quaternion.copy(head.restQuaternion).multiply(tempQuatRef.current)
    }

    const shoulderOffset = body.shoulderWidth * 0.026
    if (clavL) {
      applyWorldOffsetToBone(clavL, shoulderOffset, breath * 0.14, 0)
    }
    if (clavR) {
      applyWorldOffsetToBone(clavR, -shoulderOffset, breath * 0.14, 0)
    }
  })

  if (!rigBundle) return null

  const activeHairEntry = HAIR_CATALOG.find((h) => h.id === eyesHair.hairStyle)

  return (
    <group name="AuraHumanCC0">
      <primitive object={rigBundle.clonedScene} />

      {activeHairEntry?.file && (
        <Suspense fallback={null}>
          <RiggedAccessorySlot
            key={activeHairEntry.id}
            slotKey={`hair_${activeHairEntry.id}`}
            url={activeHairEntry.file}
            bodyBonesByName={rigBundle.bonesByName}
            bodyBindMatrix={rigBundle.primaryBindMatrix}
            kind="hair"
            colorHex={eyesHair.hairColor}
            roughness={eyesHair.hairRoughness}
            wireframe={wireframe}
            registerMeshes={registerAccessoryMeshes}
          />
        </Suspense>
      )}

      {eyesHair.showOutfit && (
        <Suspense fallback={null}>
          <RiggedAccessorySlot
            slotKey="cloth_tshirt"
            url={TSHIRT_URL}
            bodyBonesByName={rigBundle.bonesByName}
            bodyBindMatrix={rigBundle.primaryBindMatrix}
            kind="garment"
            colorHex={eyesHair.outfitColor}
            roughness={0.86}
            wireframe={wireframe}
            registerMeshes={registerAccessoryMeshes}
          />
          <RiggedAccessorySlot
            slotKey="cloth_shorts"
            url={SHORTS_URL}
            bodyBonesByName={rigBundle.bonesByName}
            bodyBindMatrix={rigBundle.primaryBindMatrix}
            kind="garment"
            colorHex={eyesHair.outfitColor}
            roughness={0.88}
            wireframe={wireframe}
            registerMeshes={registerAccessoryMeshes}
          />
        </Suspense>
      )}
    </group>
  )
}
