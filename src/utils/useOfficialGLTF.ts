import { useLoader } from '@react-three/fiber'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'

/**
 * Loads GLB/GLTF models using Three.js r187's official GLTFLoader rather than
 * three-stdlib's older fork, which breaks sparse KHR_mesh_quantization morph targets.
 */
export function useOfficialGLTF(url: string): GLTF {
  return useLoader(GLTFLoader, url)
}

useOfficialGLTF.preload = (url: string) => {
  useLoader.preload(GLTFLoader, url)
}
