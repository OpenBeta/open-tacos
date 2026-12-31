// Minimal POSIX path helpers for browser bundles.
// Some client components import `basename`/`extname` from Node's `path`,
// which is not available in the browser bundle on Workers.

export function basename (p: string, ext?: string): string {
  const trimmed = String(p ?? '').replace(/\/+$/, '')
  const idx = trimmed.lastIndexOf('/')
  let base = idx === -1 ? trimmed : trimmed.slice(idx + 1)
  if (ext != null && base.endsWith(ext) && base !== ext) {
    base = base.slice(0, -ext.length)
  }
  return base
}

export function extname (p: string): string {
  const base = basename(p)
  const idx = base.lastIndexOf('.')
  return idx <= 0 ? '' : base.slice(idx)
}

export function dirname (p: string): string {
  const trimmed = String(p ?? '').replace(/\/+$/, '')
  const idx = trimmed.lastIndexOf('/')
  if (idx === -1) return '.'
  return idx === 0 ? '/' : trimmed.slice(0, idx)
}

export function join (...parts: string[]): string {
  return parts.filter(Boolean).join('/').replace(/\/{2,}/g, '/')
}

const path = { basename, extname, dirname, join, sep: '/' }
export default path
