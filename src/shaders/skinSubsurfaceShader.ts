import * as THREE from 'three'
import type { SkinParams } from '../types/character'
import { computeSkinColors } from '../utils/colorScience'
import type { ProceduralSkinTexturePack } from '../utils/proceduralTextures'

export interface SkinShaderUniforms {
  uSubsurfaceColor: { value: THREE.Color }
  uSubsurfaceStrength: { value: number }
  uPoreMap: { value: THREE.Texture }
  uPoreRepeat: { value: number }
  uPoreStrength: { value: number }
  uWrinkleMap: { value: THREE.Texture }
  uWrinkleRepeat: { value: number }
  uWrinkleStrength: { value: number }
  uFreckleMap: { value: THREE.Texture }
  uFreckleRepeat: { value: number }
  uFreckleStrength: { value: number }
}

export interface EnhancedSkinMaterial extends THREE.MeshPhysicalMaterial {
  userData: {
    skinUniforms: SkinShaderUniforms
    isProceduralMesh: boolean
  }
}

/**
 * Builds a physically-based MeshPhysicalMaterial extended via onBeforeCompile with:
 * 1. Dual-lobe dermal Subsurface Scattering (Penner wrapped diffuse hemoglobin scatter +
 *    view-dependent backlit translucency across ears, nose, and rim edges).
 * 2. Multi-scale tangent-space normal detail blending (Voronoi micro-pores + fine dermal wrinkles).
 * 3. Organic melanin freckle darkening in albedo space prior to PBR lighting.
 * 4. Dual specular response: base dermal micro-roughness + oily clearcoat sebum/sweat + soft vellus sheen.
 */
export function createSkinSubsurfaceMaterial(options: {
  baseMap?: THREE.Texture | null
  baseNormalMap?: THREE.Texture | null
  textures: ProceduralSkinTexturePack
  isProceduralMesh?: boolean
}): EnhancedSkinMaterial {
  const { baseMap = null, baseNormalMap = null, textures, isProceduralMesh = false } = options

  const uniforms: SkinShaderUniforms = {
    uSubsurfaceColor: { value: new THREE.Color('#d4422a') },
    uSubsurfaceStrength: { value: 0.58 },
    uPoreMap: { value: textures.poreNormalMap },
    uPoreRepeat: { value: isProceduralMesh ? 8.0 : 14.0 },
    uPoreStrength: { value: 0.42 },
    uWrinkleMap: { value: textures.wrinkleNormalMap },
    uWrinkleRepeat: { value: isProceduralMesh ? 4.0 : 7.5 },
    uWrinkleStrength: { value: 0.14 },
    uFreckleMap: { value: textures.freckleMaskMap },
    uFreckleRepeat: { value: isProceduralMesh ? 4.0 : 6.0 },
    uFreckleStrength: { value: 0.16 },
  }

  const material = new THREE.MeshPhysicalMaterial({
    name: 'Skin_PBR_SSS',
    map: baseMap,
    normalMap: baseNormalMap ?? textures.neutralNormalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: textures.roughnessMicroMap,
    roughness: 0.46,
    metalness: 0.0,
    ior: 1.4,
    reflectivity: 0.48,
    clearcoat: 0.18,
    clearcoatRoughness: 0.34,
    sheen: 0.24,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color('#f7e4d4'),
    envMapIntensity: 0.85,
  }) as EnhancedSkinMaterial

  material.userData = {
    skinUniforms: uniforms,
    isProceduralMesh,
  }

  material.customProgramCacheKey = () =>
    isProceduralMesh ? 'aura_skin_sss_v2_proc' : 'aura_skin_sss_v2_mesh'

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)

    // Inject custom skin PBR & SSS uniforms
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      `#include <common>
      uniform vec3 uSubsurfaceColor;
      uniform float uSubsurfaceStrength;
      uniform sampler2D uPoreMap;
      uniform float uPoreRepeat;
      uniform float uPoreStrength;
      uniform sampler2D uWrinkleMap;
      uniform float uWrinkleRepeat;
      uniform float uWrinkleStrength;
      uniform sampler2D uFreckleMap;
      uniform float uFreckleRepeat;
      uniform float uFreckleStrength;
      `,
    )

    // 1. Organic melanin freckle darkening prior to PBR lighting
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      #ifdef USE_NORMALMAP_TANGENTSPACE
        if ( uFreckleStrength > 0.001 ) {
          float freckleSample = texture2D( uFreckleMap, vNormalMapUv * uFreckleRepeat ).r;
          vec3 freckleTint = vec3( 0.44, 0.25, 0.16 );
          diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * freckleTint, freckleSample * uFreckleStrength * 0.75 );
        }
      #endif
      `,
    )

    // 2. Expand normal_fragment_maps chunk to blend micro-pores & dermal wrinkles in tangent space
    const patchedNormalChunk = THREE.ShaderChunk.normal_fragment_maps.replace(
      'normal = normalize( tbn * mapN );',
      `
      if ( uPoreStrength > 0.001 ) {
        vec3 poreN = texture2D( uPoreMap, vNormalMapUv * uPoreRepeat ).xyz * 2.0 - 1.0;
        mapN.xy += poreN.xy * ( uPoreStrength * 0.65 );
      }
      if ( uWrinkleStrength > 0.001 ) {
        vec3 wrinkleN = texture2D( uWrinkleMap, vNormalMapUv * uWrinkleRepeat ).xyz * 2.0 - 1.0;
        mapN.xy += wrinkleN.xy * ( uWrinkleStrength * 0.90 );
      }
      mapN = normalize( mapN );
      normal = normalize( tbn * mapN );
      `,
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      patchedNormalChunk,
    )

    // 3. Expand lights_physical_pars_fragment chunk to inject wrapped hemoglobin SSS + backlit rim scatter
    const patchedLightsChunk = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
      'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
      `reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
      if ( uSubsurfaceStrength > 0.001 ) {
        float sssRawNL = dot( geometryNormal, directLight.direction );
        float sssWrap = saturate( ( sssRawNL + 0.44 ) / 1.44 );
        float sssTerminator = max( 0.0, sssWrap - dotNL );
        vec3 sssTransDir = normalize( directLight.direction + geometryNormal * 0.45 );
        float sssBack = pow( saturate( dot( geometryViewDir, - sssTransDir ) ), 2.7 ) * 0.34;
        vec3 sssContribution = directLight.color * diffuseBRDF * uSubsurfaceColor * ( sssTerminator * 0.95 + sssBack ) * uSubsurfaceStrength;
        reflectedLight.directDiffuse += sssContribution * ( 1.0 - F );
      }
      `,
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_physical_pars_fragment>',
      patchedLightsChunk,
    )
  }

  return material
}

/**
 * Synchronizes UI SkinParams into the EnhancedSkinMaterial properties and custom GLSL uniforms
 * without triggering shader recompilation.
 */
export function updateSkinMaterial(
  material: EnhancedSkinMaterial,
  skin: SkinParams,
  wireframe: boolean,
): void {
  const { albedoTint, proceduralAlbedo, subsurfaceColor } = computeSkinColors(
    skin.melanin,
    skin.hemoglobin,
  )

  material.color.copy(material.userData.isProceduralMesh ? proceduralAlbedo : albedoTint)
  material.roughness = THREE.MathUtils.clamp(skin.roughness - skin.skinGloss * 0.14, 0.2, 0.88)
  material.clearcoat = THREE.MathUtils.clamp(skin.skinGloss * 0.82, 0, 0.85)
  material.clearcoatRoughness = THREE.MathUtils.lerp(0.55, 0.14, skin.skinGloss)
  material.sheen = THREE.MathUtils.lerp(0.32, 0.12, skin.skinGloss)
  material.sheenColor.copy(proceduralAlbedo).lerp(new THREE.Color('#ffffff'), 0.45)
  material.normalScale.setScalar(0.4 + skin.porosity * 0.45)
  material.wireframe = wireframe

  const u = material.userData.skinUniforms
  u.uSubsurfaceColor.value.copy(subsurfaceColor)
  u.uSubsurfaceStrength.value = skin.subsurface
  u.uPoreStrength.value = skin.porosity
  u.uWrinkleStrength.value = skin.wrinkles
  u.uFreckleStrength.value = skin.freckles
}
