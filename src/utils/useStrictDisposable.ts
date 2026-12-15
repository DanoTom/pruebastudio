import { type DependencyList, useEffect, useState } from 'react'

/**
 * React 18/19 StrictMode-safe GPU resource lifecycle hook.
 * Creating WebGL geometries/materials/textures inside useEffect (rather than useMemo)
 * guarantees that StrictMode's mount -> cleanup -> remount cycle disposes the first
 * allocation cleanly and constructs a fresh, live GPU object for the active render.
 */
export function useStrictDisposable<T>(
  factory: () => T,
  dispose: (resource: T) => void,
  deps: DependencyList,
): T | null {
  const [resource, setResource] = useState<T | null>(null)

  useEffect(() => {
    const instance = factory()
    setResource(instance)
    return () => {
      dispose(instance)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return resource
}
