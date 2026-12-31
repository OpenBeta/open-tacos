import { bindings, defineConfig, defineWorker } from 'cf/config'

// Read-only latency/UI POC worker.
// Cache: Workers KV data cache (VINEXT_KV_CACHE); no R2 / Response Store bindings.
// Auth is not wired up (NextAuth v4 is not compatible with vinext/Workers), so only
// public read-only pages and staging API queries are expected to work.
export default defineConfig({
  worker: defineWorker({
    name: 'open-tacos-poc',
    entrypoint: 'src/poc-worker.ts',
    compatibilityDate: '2026-12-28',
    assets: {
      htmlHandling: 'none',
      notFoundHandling: 'none',
      runWorkerFirst: ['/*', '!/_next/static/*', '!/*/_next/static/*']
    },
    env: {
      ASSETS: bindings.assets(),
      // KV data cache namespace (open-tacos-poc-cache)
      VINEXT_KV_CACHE: bindings.kv({ id: '132dcd5cf882476091e22d82a76b8706' }),
      OPENBETA_API_SERVER: bindings.text('https://stg-api.openbeta.io'),
      OPEN_COLLECTIVE_API_URI: bindings.text('https://api.opencollective.com/graphql/v2')
    }
  })
})
