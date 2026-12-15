import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useStudioStore } from '../../store/useStudioStore'
import { createProceduralSkinTexturePack } from '../../utils/proceduralTextures'
import {
  createSkinSubsurfaceMaterial,
  updateSkinMaterial,
} from '../../shaders/skinSubsurfaceShader'
import { useStrictDisposable } from '../../utils/useStrictDisposable'

export function ProceduralHumanFallback() {
  const skinState = useStudioStore((s) => s.skin)
  const eyesHair = useStudioStore((s) => s.eyesHair)
  const wireframe = useStudioStore((s) => s.studio.wireframe)

  const rootRef = useRef<THREE.Group>(null)
  const torsoRef = useRef<THREE.Mesh>(null)
  const shoulderLRef = useRef<THREE.Group>(null)
  const shoulderRRef = useRef<THREE.Group>(null)
  const headGroupRef = useRef<THREE.Group>(null)
  const jawRef = useRef<THREE.Mesh>(null)
  const cheekLRef = useRef<THREE.Mesh>(null)
  const cheekRRef = useRef<THREE.Mesh>(null)
  const noseRef = useRef<THREE.Mesh>(null)
  const eyeLRef = useRef<THREE.Group>(null)
  const eyeRRef = useRef<THREE.Group>(null)

  const assets = useStrictDisposable(
    () => {
      const texturePack = createProceduralSkinTexturePack()
      const skinMaterial = createSkinSubsurfaceMaterial({
        textures: texturePack,
        isProceduralMesh: true,
      })

      const irisMat = new THREE.MeshPhysicalMaterial({
        name: 'Proc_Iris',
        map: texturePack.irisDetailMap,
        color: new THREE.Color('#48684b'),
        roughness: 0.14,
        clearcoat: 0.9,
        clearcoatRoughness: 0.04,
      })
      const scleraMat = new THREE.MeshPhysicalMaterial({
        name: 'Proc_Sclera',
        color: new THREE.Color('#f5f1eb'),
        roughness: 0.22,
        clearcoat: 0.85,
        clearcoatRoughness: 0.06,
      })
      const corneaMat = new THREE.MeshPhysicalMaterial({
        name: 'Proc_Cornea',
        color: new THREE.Color('#ffffff'),
        transparent: true,
        opacity: 0.16,
        roughness: 0.02,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        depthWrite: false,
      })
      const hairMat = new THREE.MeshPhysicalMaterial({
        name: 'Proc_Hair',
        color: new THREE.Color('#38251a'),
        roughness: 0.46,
        sheen: 0.6,
        sheenRoughness: 0.45,
      })
      const clothMat = new THREE.MeshPhysicalMaterial({
        name: 'Proc_Cloth',
        color: new THREE.Color('#2a2d33'),
        roughness: 0.86,
        sheen: 0.4,
        sheenRoughness: 0.85,
      })

      const torsoProfile = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.145, 0.03),
        new THREE.Vector2(0.155, 0.12),
        new THREE.Vector2(0.132, 0.25),
        new THREE.Vector2(0.158, 0.4),
        new THREE.Vector2(0.172, 0.5),
        new THREE.Vector2(0.115, 0.56),
        new THREE.Vector2(0.056, 0.58),
      ]
      const torso = new THREE.LatheGeometry(torsoProfile, 40)
      const head = new THREE.SphereGeometry(0.106, 40, 32)
      head.scale(0.88, 1.12, 0.96)
      const neck = new THREE.CylinderGeometry(0.052, 0.062, 0.13, 28)
      const limbUpper = new THREE.CapsuleGeometry(0.046, 0.24, 16, 24)
      const limbLower = new THREE.CapsuleGeometry(0.036, 0.23, 16, 24)
      const thigh = new THREE.CapsuleGeometry(0.072, 0.34, 16, 28)
      const calf = new THREE.CapsuleGeometry(0.05, 0.34, 16, 24)
      const foot = new THREE.CapsuleGeometry(0.036, 0.12, 12, 18)
      foot.rotateX(Math.PI / 2)

      const jaw = new THREE.SphereGeometry(0.078, 28, 22)
      jaw.scale(0.95, 0.72, 0.85)
      const cheek = new THREE.SphereGeometry(0.036, 20, 16)
      const nose = new THREE.ConeGeometry(0.02, 0.055, 18)
      nose.rotateX(Math.PI * 0.16)
      const eyeBall = new THREE.SphereGeometry(0.013, 20, 16)
      const irisDisk = new THREE.CircleGeometry(0.0075, 24)
      const corneaShell = new THREE.SphereGeometry(0.0138, 20, 16)

      const initState = useStudioStore.getState()
      updateSkinMaterial(skinMaterial, initState.skin, initState.studio.wireframe)

      return {
        texturePack,
        skinMaterial,
        materials: { irisMat, scleraMat, corneaMat, hairMat, clothMat },
        geometries: {
          torso,
          head,
          neck,
          limbUpper,
          limbLower,
          thigh,
          calf,
          foot,
          jaw,
          cheek,
          nose,
          eyeBall,
          irisDisk,
          corneaShell,
        },
      }
    },
    (res) => {
      res.skinMaterial.dispose()
      Object.values(res.materials).forEach((m) => m.dispose())
      Object.values(res.geometries).forEach((g) => g.dispose())
      res.texturePack.dispose()
    },
    [],
  )

  useEffect(() => {
    if (!assets) return
    updateSkinMaterial(assets.skinMaterial, skinState, wireframe)
  }, [assets, skinState, wireframe])

  useEffect(() => {
    if (!assets) return
    const { materials } = assets
    materials.irisMat.color.set(eyesHair.irisColor).multiplyScalar(1.25)
    materials.irisMat.roughness = THREE.MathUtils.lerp(0.28, 0.08, eyesHair.irisDepth)
    materials.hairMat.color.set(eyesHair.hairColor)
    materials.hairMat.roughness = eyesHair.hairRoughness
    materials.clothMat.color.set(eyesHair.outfitColor)
    Object.values(materials).forEach((m) => {
      m.wireframe = wireframe
    })
  }, [assets, eyesHair, wireframe])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const { body, face } = useStudioStore.getState()

    if (rootRef.current) {
      const hScale = 1 + body.height * 0.095
      rootRef.current.scale.set(1, hScale, 1)
    }
    if (torsoRef.current) {
      const widthX =
        1 + body.shoulderWidth * 0.16 + body.muscle * 0.12 + body.bodyFat * 0.18 + body.build * 0.06
      const depthZ = 1 + body.muscle * 0.1 + body.bodyFat * 0.24
      torsoRef.current.scale.set(widthX, 1 + Math.sin(t * 1.4) * 0.008, depthZ)
    }
    const shoulderX = 0.205 + body.shoulderWidth * 0.036 + body.muscle * 0.015 + body.build * 0.012
    const armBulk = 1 + body.muscle * 0.22 + body.bodyFat * 0.18
    if (shoulderLRef.current) {
      shoulderLRef.current.position.x = shoulderX
      shoulderLRef.current.scale.set(armBulk, 1, armBulk)
    }
    if (shoulderRRef.current) {
      shoulderRRef.current.position.x = -shoulderX
      shoulderRRef.current.scale.set(armBulk, 1, armBulk)
    }
    if (headGroupRef.current) {
      headGroupRef.current.rotation.y = Math.sin(t * 0.42) * 0.03
      headGroupRef.current.rotation.x = Math.cos(t * 0.3) * 0.012
    }
    if (jawRef.current) {
      jawRef.current.scale.set(
        1 + face.jawWidth * 0.22,
        1 + face.chinSize * 0.18,
        1 + face.chinSize * 0.15,
      )
    }
    const cheekProm = 0.048 + face.cheekbones * 0.012
    if (cheekLRef.current && cheekRRef.current) {
      cheekLRef.current.position.x = cheekProm
      cheekRRef.current.position.x = -cheekProm
    }
    if (noseRef.current) {
      noseRef.current.scale.set(
        1 + face.noseWidth * 0.35,
        1 + face.noseLength * 0.28,
        1 + face.noseHeight * 0.32,
      )
    }
    const eyeSpace = 0.033 + face.eyeSpacing * 0.006
    const eyeScale = 1 + face.eyeSize * 0.22
    if (eyeLRef.current && eyeRRef.current) {
      eyeLRef.current.position.x = eyeSpace
      eyeRRef.current.position.x = -eyeSpace
      eyeLRef.current.scale.setScalar(eyeScale)
      eyeRRef.current.scale.setScalar(eyeScale)
    }
  })

  if (!assets) return null

  const { skinMaterial, materials, geometries } = assets
  const activeTorsoMat = eyesHair.showOutfit ? materials.clothMat : skinMaterial

  return (
    <group ref={rootRef} name="ProceduralHumanFallback">
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.095, 0, 0]}>
          <mesh
            geometry={geometries.thigh}
            material={eyesHair.showOutfit ? materials.clothMat : skinMaterial}
            position={[0, 0.65, 0]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.calf}
            material={skinMaterial}
            position={[0, 0.24, 0]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={geometries.foot}
            material={skinMaterial}
            position={[0, 0.036, 0.045]}
            castShadow
            receiveShadow
          />
        </group>
      ))}

      <mesh
        ref={torsoRef}
        geometry={geometries.torso}
        material={activeTorsoMat}
        position={[0, 0.81, 0]}
        castShadow
        receiveShadow
      />

      <group ref={shoulderLRef} position={[0.205, 1.33, 0]} rotation={[0, 0, 0.14]}>
        <mesh geometry={geometries.limbUpper} material={skinMaterial} position={[0, -0.15, 0]} castShadow receiveShadow />
        <mesh geometry={geometries.limbLower} material={skinMaterial} position={[0.02, -0.43, 0.02]} castShadow receiveShadow />
      </group>
      <group ref={shoulderRRef} position={[-0.205, 1.33, 0]} rotation={[0, 0, -0.14]}>
        <mesh geometry={geometries.limbUpper} material={skinMaterial} position={[0, -0.15, 0]} castShadow receiveShadow />
        <mesh geometry={geometries.limbLower} material={skinMaterial} position={[-0.02, -0.43, 0.02]} castShadow receiveShadow />
      </group>

      <mesh geometry={geometries.neck} material={skinMaterial} position={[0, 1.43, 0]} castShadow receiveShadow />

      <group ref={headGroupRef} position={[0, 1.56, 0.01]}>
        <mesh geometry={geometries.head} material={skinMaterial} castShadow receiveShadow />
        <mesh ref={jawRef} geometry={geometries.jaw} material={skinMaterial} position={[0, -0.056, 0.024]} castShadow receiveShadow />
        <mesh ref={cheekLRef} geometry={geometries.cheek} material={skinMaterial} position={[0.048, -0.015, 0.068]} />
        <mesh ref={cheekRRef} geometry={geometries.cheek} material={skinMaterial} position={[-0.048, -0.015, 0.068]} />
        <mesh ref={noseRef} geometry={geometries.nose} material={skinMaterial} position={[0, -0.008, 0.104]} castShadow />

        <group ref={eyeLRef} position={[0.033, 0.012, 0.088]}>
          <mesh geometry={geometries.eyeBall} material={materials.scleraMat} />
          <mesh geometry={geometries.irisDisk} material={materials.irisMat} position={[0, 0, 0.0132]} />
          <mesh geometry={geometries.corneaShell} material={materials.corneaMat} />
        </group>
        <group ref={eyeRRef} position={[-0.033, 0.012, 0.088]}>
          <mesh geometry={geometries.eyeBall} material={materials.scleraMat} />
          <mesh geometry={geometries.irisDisk} material={materials.irisMat} position={[0, 0, 0.0132]} />
          <mesh geometry={geometries.corneaShell} material={materials.corneaMat} />
        </group>

        {eyesHair.hairStyle === 'short02' && (
          <mesh material={materials.hairMat} position={[0, 0.038, -0.01]} scale={[0.96, 0.92, 1.02]} castShadow>
            <sphereGeometry args={[0.105, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
          </mesh>
        )}
        {eyesHair.hairStyle === 'bob02' && (
          <group>
            <mesh material={materials.hairMat} position={[0, 0.036, -0.01]} scale={[1.02, 1.02, 1.06]} castShadow>
              <sphereGeometry args={[0.106, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.68]} />
            </mesh>
            <mesh material={materials.hairMat} position={[0, -0.04, -0.025]} castShadow>
              <cylinderGeometry args={[0.108, 0.116, 0.16, 28, 1, true, Math.PI * 0.25, Math.PI * 1.5]} />
            </mesh>
          </group>
        )}
        {eyesHair.hairStyle === 'long01' && (
          <group>
            <mesh material={materials.hairMat} position={[0, 0.036, -0.01]} scale={[1.03, 1.02, 1.06]} castShadow>
              <sphereGeometry args={[0.106, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
            </mesh>
            <mesh material={materials.hairMat} position={[0, -0.14, -0.042]} castShadow>
              <cylinderGeometry args={[0.105, 0.135, 0.34, 28, 1, true, Math.PI * 0.35, Math.PI * 1.3]} />
            </mesh>
          </group>
        )}
        {eyesHair.hairStyle === 'afro01' && (
          <mesh material={materials.hairMat} position={[0, 0.055, -0.018]} scale={[1.15, 1.08, 1.12]} castShadow>
            <dodecahedronGeometry args={[0.135, 2]} />
          </mesh>
        )}
      </group>
    </group>
  )
}
