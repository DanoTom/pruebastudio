/**
 * Resolves a public/ static asset path cleanly against Vite's configured `base`
 * (e.g. `/` in local dev vs `/pruebastudio/` on GitHub Pages).
 */
export function publicAssetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL || '/'
  const normalizedBase = base.endsWith('/') ? base : `${base}/`
  const normalizedPath = relativePath.replace(/^\/+/, '')
  return `${normalizedBase}${normalizedPath}`
}
