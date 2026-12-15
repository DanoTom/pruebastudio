import * as THREE from 'three'
import type { BodyParams, FaceParams } from '../types/character'

/**
 * Ordered list of active morph targets driven by AURA Studio Phase 1.
 * Pruning unused targets (breast dynamics, child macro, ear morphs, etc.)
 * cuts WebGL DataArrayTexture VRAM and per-vertex GPU shader loops by ~65%.
 */
export const ACTIVE_MORPH_NAMES = [
  'height_short',
  'height_tall',
  'muscle_min',
  'muscle_max',
  'weight_min',
  'weight_max',
  'gender_female',
  'gender_male',
  'proportions_uncommon',
  'proportions_ideal',
  'age_old',
  'corr_gender_female__age_old',
  'corr_gender_male__age_old',
  'corr_gender_female__muscle_min',
  'corr_gender_female__muscle_max',
  'corr_gender_male__muscle_min',
  'corr_gender_male__muscle_max',
  'corr_gender_female__weight_min',
  'corr_gender_female__weight_max',
  'corr_gender_male__weight_min',
  'corr_gender_male__weight_max',
  'corr_weight_min__muscle_min',
  'corr_weight_min__muscle_max',
  'corr_weight_max__muscle_min',
  'corr_weight_max__muscle_max',
  'face_jaw_width_decr',
  'face_jaw_width_incr',
  'face_chin_decr',
  'face_chin_incr',
  'face_nose_width_decr',
  'face_nose_width_incr',
  'face_nose_length_decr',
  'face_nose_length_incr',
  'face_nose_height_decr',
  'face_nose_height_incr',
  'face_eye_size_decr',
  'face_eye_size_incr',
  'face_eye_spacing_decr',
  'face_eye_spacing_incr',
  'face_eye_tilt_decr',
  'face_eye_tilt_incr',
  'face_cheekbones_decr',
  'face_cheekbones_incr',
  'face_lips_decr',
  'face_lips_incr',
  'face_mouth_width_decr',
  'face_mouth_width_incr',
  'face_forehead_decr',
  'face_forehead_incr',
  'blink_left',
  'blink_right',
  'look_left',
  'look_right',
  'look_down',
  'look_up',
] as const

export const ACTIVE_MORPH_COUNT = ACTIVE_MORPH_NAMES.length

/**
 * Compacts a mesh's BufferGeometry in-place (cloning its geometry shell safely) so that:
 * 1. Only active studio morph targets remain in morphAttributes (eliminating unused GPU layers).
 * 2. Secondary meshes (hair, garments, teeth, lashes) optionally drop morph normal attributes,
 *    halving DataArrayTexture width while preserving full position deformation.
 * 3. Every morphTargetInfluence is cleanly zero-initialized (fixing GLBs with default weights=1).
 * Returns a fast lookup table mapping each ACTIVE_MORPH_NAMES slot -> local morph index (or -1).
 */
export function compactMeshMorphTargets(
  mesh: THREE.Mesh,
  keepMorphNormals: boolean,
): { disposedGeometry: THREE.BufferGeometry; slotToLocalIndex: Int16Array } {
  const srcGeom = mesh.geometry
  const srcDict = mesh.morphTargetDictionary
  const slotToLocalIndex = new Int16Array(ACTIVE_MORPH_COUNT).fill(-1)

  const clonedGeom = srcGeom.clone()
  clonedGeom.morphTargetsRelative = srcGeom.morphTargetsRelative

  if (!srcDict || !srcGeom.morphAttributes.position) {
    mesh.geometry = clonedGeom
    if (mesh.morphTargetInfluences) {
      mesh.morphTargetInfluences.fill(0)
    }
    return { disposedGeometry: clonedGeom, slotToLocalIndex }
  }

  const srcPositions = srcGeom.morphAttributes.position
  const srcNormals = keepMorphNormals ? srcGeom.morphAttributes.normal : undefined

  const nextPositions: THREE.BufferAttribute[] = []
  const nextNormals: THREE.BufferAttribute[] = []
  const nextDict: Record<string, number> = {}

  for (let slot = 0; slot < ACTIVE_MORPH_COUNT; slot++) {
    const name = ACTIVE_MORPH_NAMES[slot]
    const oldIdx = srcDict[name]
    if (oldIdx === undefined || !srcPositions[oldIdx]) continue

    const newIdx = nextPositions.length
    nextPositions.push(srcPositions[oldIdx] as THREE.BufferAttribute)
    if (srcNormals && srcNormals[oldIdx]) {
      nextNormals.push(srcNormals[oldIdx] as THREE.BufferAttribute)
    }
    nextDict[name] = newIdx
    slotToLocalIndex[slot] = newIdx
  }

  clonedGeom.morphAttributes = {
    position: nextPositions,
    ...(srcNormals && nextNormals.length === nextPositions.length ? { normal: nextNormals } : {}),
  }

  mesh.geometry = clonedGeom
  mesh.morphTargetDictionary = nextDict
  mesh.morphTargetInfluences = new Array<number>(nextPositions.length).fill(0)

  return { disposedGeometry: clonedGeom, slotToLocalIndex }
}

/**
 * Zero-allocation morph solver writing all 55 active weights directly into a reusable Float32Array.
 */
export function writeMorphWeightsInto(
  out: Float32Array,
  body: BodyParams,
  face: FaceParams,
  blinkWeight = 0,
  lookX = 0,
  lookY = 0,
): void {
  const setBipolar = (negSlot: number, posSlot: number, val: number) => {
    const v = THREE.MathUtils.clamp(val, -1, 1)
    out[negSlot] = v < 0 ? -v : 0
    out[posSlot] = v > 0 ? v : 0
  }

  // 0..10: primary body morphology
  setBipolar(0, 1, body.height)
  setBipolar(2, 3, body.muscle)
  setBipolar(4, 5, body.bodyFat)
  setBipolar(6, 7, body.build)
  setBipolar(8, 9, body.shoulderWidth * 0.55)
  const ageOld = THREE.MathUtils.clamp(body.age, 0, 1)
  out[10] = ageOld

  // 11..24: 2nd-order MakeHuman anatomical corrective morphs
  const mMin = out[2]
  const mMax = out[3]
  const wMin = out[4]
  const wMax = out[5]
  const gFem = out[6]
  const gMale = out[7]

  out[11] = gFem * ageOld
  out[12] = gMale * ageOld
  out[13] = gFem * mMin
  out[14] = gFem * mMax
  out[15] = gMale * mMin
  out[16] = gMale * mMax
  out[17] = gFem * wMin
  out[18] = gFem * wMax
  out[19] = gMale * wMin
  out[20] = gMale * wMax
  out[21] = wMin * mMin
  out[22] = wMin * mMax
  out[23] = wMax * mMin
  out[24] = wMax * mMax

  // 25..48: facial structure morph targets
  setBipolar(25, 26, face.jawWidth)
  setBipolar(27, 28, face.chinSize)
  setBipolar(29, 30, face.noseWidth)
  setBipolar(31, 32, face.noseLength)
  setBipolar(33, 34, face.noseHeight)
  setBipolar(35, 36, face.eyeSize)
  setBipolar(37, 38, face.eyeSpacing)
  setBipolar(39, 40, face.eyeTilt)
  setBipolar(41, 42, face.cheekbones)
  setBipolar(43, 44, face.lipsFullness)
  setBipolar(45, 46, face.mouthWidth)
  setBipolar(47, 48, face.foreheadHeight)

  // 49..54: blink & eye saccades
  const b = THREE.MathUtils.clamp(blinkWeight, 0, 1)
  out[49] = b
  out[50] = b
  setBipolar(51, 52, lookX)
  setBipolar(53, 54, lookY)
}

export interface CompactedMeshBinding {
  mesh: THREE.Mesh
  slotToLocalIndex: Int16Array
}

/**
 * Applies precomputed Float32Array morph weights to compacted meshes with zero GC allocations.
 */
export function applyCompactedMorphWeights(
  bindings: CompactedMeshBinding[],
  weights: Float32Array,
  lerpAlpha = 1,
): void {
  const direct = lerpAlpha >= 0.999
  for (let m = 0; m < bindings.length; m++) {
    const { mesh, slotToLocalIndex } = bindings[m]
    const influences = mesh.morphTargetInfluences
    if (!influences) continue

    for (let slot = 0; slot < ACTIVE_MORPH_COUNT; slot++) {
      const localIdx = slotToLocalIndex[slot]
      if (localIdx < 0) continue
      const targetVal = weights[slot]
      if (direct) {
        influences[localIdx] = targetVal
      } else {
        const cur = influences[localIdx]
        if (Math.abs(cur - targetVal) > 0.0001) {
          influences[localIdx] = cur + (targetVal - cur) * lerpAlpha
        } else if (cur !== targetVal) {
          influences[localIdx] = targetVal
        }
      }
    }
  }
}

export interface BoneRestCache {
  bone: THREE.Bone
  restPosition: THREE.Vector3
  restQuaternion: THREE.Quaternion
}

export function captureBoneRestState(skeleton: THREE.Skeleton): Map<string, BoneRestCache> {
  const map = new Map<string, BoneRestCache>()
  for (const bone of skeleton.bones) {
    map.set(bone.name, {
      bone,
      restPosition: bone.position.clone(),
      restQuaternion: bone.quaternion.clone(),
    })
  }
  return map
}

const _tmpDeltaWorld = new THREE.Vector3()
const _tmpParentInv = new THREE.Matrix4()
const _tmpParentRotInv = new THREE.Matrix3()
const _tmpLocalDelta = new THREE.Vector3()

export function bindAccessoryToBodySkeleton(
  accessoryMesh: THREE.SkinnedMesh,
  bodyBonesByName: Map<string, THREE.Bone>,
  bodyBindMatrix: THREE.Matrix4,
): void {
  const origSkeleton = accessoryMesh.skeleton
  if (!origSkeleton) return

  const remappedBones: THREE.Bone[] = origSkeleton.bones.map((bone) => {
    return bodyBonesByName.get(bone.name) ?? bone
  })
  const clonedInverses = origSkeleton.boneInverses.map((inv) => inv.clone())
  const sharedSkeleton = new THREE.Skeleton(remappedBones, clonedInverses)
  accessoryMesh.bind(sharedSkeleton, bodyBindMatrix)
}

export function applyWorldOffsetToBone(
  cache: BoneRestCache,
  worldDeltaX: number,
  worldDeltaY: number,
  worldDeltaZ: number,
): void {
  const { bone, restPosition } = cache
  const parent = bone.parent
  if (!parent) {
    bone.position.set(
      restPosition.x + worldDeltaX,
      restPosition.y + worldDeltaY,
      restPosition.z + worldDeltaZ,
    )
    return
  }

  parent.updateWorldMatrix(true, false)
  _tmpParentInv.copy(parent.matrixWorld).invert()
  _tmpParentRotInv.setFromMatrix4(_tmpParentInv)
  _tmpDeltaWorld.set(worldDeltaX, worldDeltaY, worldDeltaZ)
  _tmpLocalDelta.copy(_tmpDeltaWorld).applyMatrix3(_tmpParentRotInv)

  bone.position.copy(restPosition).add(_tmpLocalDelta)
}
