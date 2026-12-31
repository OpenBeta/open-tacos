import path from 'node:path'
import { readFileSync } from 'node:fs'
import { defineConfig, transformWithEsbuild, type Plugin } from 'vite'
import vinext from 'vinext'
import { cloudflare } from '@cloudflare/vite-plugin'
import { kvDataAdapter } from '@vinext/cloudflare/cache/kv-data-adapter'
import { transform } from '@svgr/core'
import svgrJsx from '@svgr/plugin-jsx'
import svgrSvgo from '@svgr/plugin-svgo'

// The app imports SVG icons as React components (Next uses @svgr/webpack).
// vinext ignores webpack/turbopack loaders and treats .svg imports as image
// objects, so rewrite .svg imports to a ?svgr query before vinext's
// vinext:image-imports transform sees them, then compile with SVGR.
function svgrPlugin (): Plugin {
  const prefix = '\0openbeta-svgr:'
  const svgImportRe = /(from\s+['"])([^'"]+\.svg)(['"])/g
  return {
    name: 'openbeta-svgr',
    enforce: 'pre' as const,
    transform (code: string, id: string) {
      const file = id.split('?')[0]
      if (file.includes('node_modules') || !/\.[jt]sx?$/.test(file) || !code.includes('.svg')) return null
      let changed = false
      const out = code.replace(svgImportRe, (match, pre: string, spec: string, post: string) => {
        if (spec.includes('?')) return match
        changed = true
        return `${pre}${spec}?svgr${post}`
      })
      return changed ? { code: out, map: null } : null
    },
    async resolveId (this: { resolve: (source: string, importer?: string, options?: { skipSelf?: boolean }) => Promise<{ id: string } | null> }, source: string, importer?: string) {
      if (!source.endsWith('.svg?svgr')) return null
      const raw = source.slice(0, -'?svgr'.length)
      const resolved = await this.resolve(raw, importer, { skipSelf: true })
      let file = resolved?.id
      if (file == null) {
        if (raw.startsWith('@/')) file = path.resolve(process.cwd(), 'src', raw.slice(2))
        else if (raw.startsWith('.')) file = path.resolve(path.dirname(importer ?? ''), raw)
        else if (path.isAbsolute(raw)) file = raw
        else return null
      }
      const imageVirtual = /^\0vinext-image-(?:url|meta):(.*)$/.exec(file)
      if (imageVirtual != null) file = imageVirtual[1]
      if (!path.isAbsolute(file)) return null
      return prefix + file
    },
    async load (id: string) {
      if (!id.startsWith(prefix)) return null
      const file = id.slice(prefix.length)
      const svg = readFileSync(file, 'utf8')
      const jsxCode = await transform(svg, {
        plugins: [svgrSvgo, svgrJsx],
        icon: true
      }, {
        componentName: 'SvgComponent',
        filePath: file
      })
      const result = await transformWithEsbuild(jsxCode, `${file}.tsx`, { loader: 'tsx' })
      return { code: result.code, map: null }
    }
  }
}

// Basic cache for the read-only POC: Workers KV data cache (binding VINEXT_KV_CACHE),
// no R2 / Response Store bindings required.
export default defineConfig({
  resolve: {
    alias: [
      // vinext ignores next.config.js images.loader/loaderFile. Use a plain <img>
      // wrapper that recreates src/image-loader.js (CDN resize + srcSet).
      {
        find: 'next/image',
        replacement: path.resolve(process.cwd(), 'src/lib/vinext-image.tsx')
      },
      // Client components import Node's `path`; use a tiny browser-safe shim.
      {
        find: /^path$/,
        replacement: path.resolve(process.cwd(), 'src/lib/path-shim.ts')
      }
    ]
  },
  plugins: [
    svgrPlugin(),
    vinext({
      cache: {
        data: kvDataAdapter()
      }
    }),
    cloudflare({
      viteEnvironment: {
        name: 'rsc',
        childEnvironments: ['ssr']
      }
    })
  ]
})
