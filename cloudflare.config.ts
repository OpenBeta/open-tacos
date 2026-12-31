import { bindings, defineConfig, defineWorker } from 'cf/config'
import { createWorkersResponseStoreSelfContainedConfig } from '@vinext/cloudflare/cache/config'

const cache = await createWorkersResponseStoreSelfContainedConfig({
  worker: 'open-tacos-poc',
  bucket: 'open-tacos-poc-response-store-cache-bodies'
})

export default defineConfig({
  worker: defineWorker({
    ...cache,
    name: 'open-tacos-poc',
    entrypoint: 'vinext/server/fetch-handler',
    compatibilityDate: '2026-12-28',
    assets: {
      htmlHandling: 'none',
      notFoundHandling: 'none',
      runWorkerFirst: ['/*', '!/_next/static/*', '!/*/_next/static/*']
    },
    env: {
      ...cache.env,
      ASSETS: bindings.assets(),
      OPENBETA_API_SERVER: bindings.text('https://stg-api.openbeta.io'),
      AUTH0_DOMAIN: bindings.secret(),
      AUTH0_CLIENT_ID: bindings.secret(),
      AUTH0_CLIENT_SECRET: bindings.secret(),
      AUTH0_MGMT_CLIENT_ID: bindings.secret(),
      AUTH0_MGMT_CLIENT_SECRET: bindings.secret(),
      AUTH0_MGMT_CLIENT_AUDIENCE: bindings.secret(),
      NEXTAUTH_SECRET: bindings.secret(),
      GC_BUCKET_NAME: bindings.secret()
    }
  })
})
