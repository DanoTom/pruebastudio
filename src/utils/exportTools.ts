import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'

/**
 * Exports the currently configured 3D human subject group (with live morph influences & PBR materials)
 * as a binary .GLB file for use in Blender, Unreal Engine, Unity, Godot, or Three.js.
 */
export async function exportSubjectAsGlb(
  subjectRoot: THREE.Object3D,
  filename = 'aura-human-studio.glb',
): Promise<void> {
  const exporter = new GLTFExporter()

  const binaryBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      subjectRoot,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(result)
        } else {
          const json = JSON.stringify(result)
          resolve(new TextEncoder().encode(json).buffer)
        }
      },
      (error) => reject(error),
      {
        binary: true,
        onlyVisible: true,
        includeCustomExtensions: false,
      },
    )
  })

  const blob = new Blob([binaryBuffer], { type: 'model/gltf-binary' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * Captures the live post-processed WebGL studio frame (ACES Filmic + Bloom + SMAA)
 * cleanly without resizing the active EffectComposer render target or triggering context loss.
 */
export function captureHighResStudioPhoto(
  gl: THREE.WebGLRenderer,
  filename = 'aura-studio-render.png',
): void {
  const dataUrl = gl.domElement.toDataURL('image/png', 1.0)
  const anchor = document.createElement('a')
  anchor.href = dataUrl
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
}
