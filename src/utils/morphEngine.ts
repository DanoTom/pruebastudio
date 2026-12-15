import * as THREE from 'three'
import type { BodyParams, FaceParams } from '../types/character'

export interface JointOffsetsData {
  version: number
  rig: string
  bones: Record<string, [number, number, number]>
  morphs: Record<string, Record<string, [number, number, number]>>
}

/**
 * Evaluates all primary and 2nd-order anatomical corrective morph target weights
 * from intuitive studio sliders [-1, 1] / [0, 1].
 */
export function computeMorphWeights(
  body: BodyParams,
  face: FaceParams,
  blinkWeight = 0,
  lookX = 0,
  lookY = 0,
): Record<string, number> {
  const weights: Record<string, number> = {}

  const setBipolar = (negName: string, posName: string, value: number) => {
    const v = THREE.MathUtils.clamp(value, -1, 1)
    weights[negName] = v < 0 ? -v : 0
    weights[posName] = v > 0 ? v : 0
  }

  // Primary body morphology
  setBipolar('height_short', 'height_tall', body.height)
  setBipolar('muscle_min', 'muscle_max', body.muscle)
  setBipolar('weight_min', 'weight_max', body.bodyFat)
  setBipolar('gender_female', 'gender_male', body.build)
  setBipolar('proportions_uncommon', 'proportions_ideal', body.shoulderWidth * 0.55)
  weights.age_old = THREE.MathUtils.clamp(body.age, 0, 1)
  weights.age_child = 0

  // 2nd-order MakeHuman corrective morphs (prevent anatomical collapse when combining extremes)
  const gFem = weights.gender_female
  const gMale = weights.gender_male
  const wMin = weights.weight_min
  const wMax = weights.weight_max
  const mMin = weights.muscle_min
  const mMax = weights.muscle_max
  const ageOld = weights.age_old

  weights.corr_gender_female__age_old = gFem * ageOld
  weights.corr_gender_male__age_old = gMale * ageOld
  weights.corr_gender_female__muscle_min = gFem * mMin
  weights.corr_gender_female__muscle_max = gFem * mMax
  weights.corr_gender_male__muscle_min = gMale * mMin
  weights.corr_gender_male__muscle_max = gMale * mMax
  weights.corr_gender_female__weight_min = gFem * wMin
  weights.corr_gender_female__weight_max = gFem * wMax
  weights.corr_gender_male__weight_min = gMale * wMin
  weights.corr_gender_male__weight_max = gMale * wMax
  weights.corr_weight_min__muscle_min = wMin * mMin
  weights.corr_weight_min__muscle_max = wMin * mMax
  weights.corr_weight_max__muscle_min = wMax * mMin
  weights.corr_weight_max__muscle_max = wMax * mMax

  // Facial structure morph targets
  setBipolar('face_jaw_width_decr', 'face_jaw_width_incr', face.jawWidth)
  setBipolar('face_chin_decr', 'face_chin_incr', face.chinSize)
  setBipolar('face_nose_width_decr', 'face_nose_width_incr', face.noseWidth)
  setBipolar('face_nose_length_decr', 'face_nose_length_incr', face.noseLength)
  setBipolar('face_nose_height_decr', 'face_nose_height_incr', face.noseHeight)
  setBipolar('face_eye_size_decr', 'face_eye_size_incr', face.eyeSize)
  setBipolar('face_eye_spacing_decr', 'face_eye_spacing_incr', face.eyeSpacing)
  setBipolar('face_eye_tilt_decr', 'face_eye_tilt_incr', face.eyeTilt)
  setBipolar('face_cheekbones_decr', 'face_cheekbones_incr', face.cheekbones)
  setBipolar('face_lips_decr', 'face_lips_incr', face.lipsFullness)
  setBipolar('face_mouth_width_decr', 'face_mouth_width_incr', face.mouthWidth)
  setBipolar('face_forehead_decr', 'face_forehead_incr', face.foreheadHeight)

  // Subtle living eye blink & gaze micro-saccades
  weights.blink_left = THREE.MathUtils.clamp(blinkWeight, 0, 1)
  weights.blink_right = THREE.MathUtils.clamp(blinkWeight, 0, 1)
  setBipolar('look_left', 'look_right', lookX)
  setBipolar('look_down', 'look_up', lookY)

  return weights
}

/**
 * Applies a dictionary of morph weights smoothly or directly to every mesh under a root object.
 */
export function applyMorphWeightsToMeshes(
  meshes: THREE.Mesh[],
  weights: Record<string, number>,
  lerpAlpha = 1,
): void {
  for (let m = 0; m < meshes.length; m++) {
    const mesh = meshes[m]
    const dict = mesh.morphTargetDictionary
    const influences = mesh.morphTargetInfluences
    if (!dict || !influences) continue

    for (const [name, targetVal] of Object.entries(weights)) {
      const idx = dict[name]
      if (idx === undefined) continue
      if (lerpAlpha >= 0.999) {
        influences[idx] = targetVal
      } else {
        influences[idx] = THREE.MathUtils.lerp(influences[idx], targetVal, lerpAlpha)
      }
    }
  }
}

export interface BoneRestCache {
  bone: THREE.Bone
  restPosition: THREE.Vector3
  restQuaternion: THREE.Quaternion
}

/**
 * Captures each bone's initial local rest position & quaternion for clean non-destructive
 * procedural breathing, gaze head tilt, and shoulder-breadth offsets.
 */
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

/**
 * Re-binds a secondary SkinnedMesh (hair or studio garment) to the primary body skeleton
 * while keeping the secondary mesh's original bone index order & inverse bind matrices intact.
 */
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

/**
 * Applies a subtle world-space translation delta onto a bone relative to its rest position
 * (used for live shoulder breadth sculpting without breaking the skeleton hierarchy).
 */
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
