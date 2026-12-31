import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const isVinext = process.env.VINEXT === 'true'

// tsconfig.json has `paths` entries redirecting @openbeta/sandbag and the @turf/* packages
// to their real .d.ts files, because their package.json "exports" maps lack a "types"
// condition and Next 16 forces moduleResolution "bundler" (which strictly respects
// "exports"). Next's bundler also reads tsconfig `paths` for *actual* module resolution,
// not just type-checking — so without the aliases below, those imports resolve to
// type-only .d.ts files with no runtime exports, and every import from them is `undefined`
// (e.g. GradeScales.EWBANK, lineString(), lineToPolygon() all silently become undefined).
// These aliases override that back to the real JS implementation.
const sandbagEsmPath = path.join(path.dirname(require.resolve('@openbeta/sandbag')), 'sandbag.esm.js')
const turfHelpersPath = require.resolve('@turf/helpers')
const turfBboxPath = require.resolve('@turf/bbox')
const turfLineToPolygonPath = require.resolve('@turf/line-to-polygon')
// Vite/vinext needs the ESM entry (package `import` condition); the CommonJS
// build nests the default export under `.default`, breaking client calls.
const turfEsmPath = (cjsPath) => path.join(path.dirname(cjsPath), '../es/index.js')
const turfResolveAlias = {
  '@openbeta/sandbag': sandbagEsmPath,
  '@turf/helpers': isVinext ? turfEsmPath(turfHelpersPath) : turfHelpersPath,
  '@turf/bbox': isVinext ? turfEsmPath(turfBboxPath) : turfBboxPath,
  '@turf/line-to-polygon': isVinext ? turfEsmPath(turfLineToPolygonPath) : turfLineToPolygonPath
}

export default {
  // Railway builds and runs this via docker/Dockerfile (see railway.toml), which serves the
  // standalone output via `node server.js`. Don't use `next start`/`yarn dev` against a build
  // made with this config — Next 16 refuses to run `next start` when output is "standalone".
  // Vinext + the Cloudflare Vite plugin build to their own output directory, so suppress
  // standalone output when running the vinext scripts.
  output: isVinext ? undefined : 'standalone',
  images: {
    loader: 'custom',
    loaderFile: './src/image-loader.js'
  },
  typescript: {
    ignoreBuildErrors: false,
    // Scopes the production type-check to app source, excluding tests (see tsconfig.build.json).
    tsconfigPath: './tsconfig.build.json'
  },
  webpack (config, { isServer }) { // required by @svgr/webpack lib (used when building with --webpack)
    const fileLoaderRule = config.module.rules.find((rule) => rule.test?.test?.('.svg'))

    config.externals = [...config.externals, isServer ? { canvas: 'canvas', jsdom: 'jsdom', paper: 'paper' } : {}]
    config.resolve.alias['@openbeta/sandbag'] = sandbagEsmPath
    config.resolve.alias['@turf/helpers'] = turfHelpersPath
    config.resolve.alias['@turf/bbox'] = turfBboxPath
    config.resolve.alias['@turf/line-to-polygon'] = turfLineToPolygonPath

    config.module.rules.push({
      test: /\.svg$/i,
      issuer: fileLoaderRule.issuer,

      // issuer: /\.[jt]sx?$/,
      use: ['@svgr/webpack']
    })
    fileLoaderRule.exclude = /\.svg$/i
    return config
  },
  // Turbopack is the default bundler as of Next 16; mirrors the webpack config above
  turbopack: {
    rules: {
      '*.svg': {
        loaders: ['@svgr/webpack'],
        as: '*.js'
      }
    },
    resolveAlias: turfResolveAlias
  },
  serverExternalPackages: ['canvas', 'jsdom', 'paper'],
  async rewrites () {
    return [
      { // A hack to pass ?gallery=true to getStaticProps()
        source: '/u/:uid/:postid',
        has: [
          {
            type: 'query',
            key: 'gallery',
            value: 'true'
          }],
        destination: '/u/:uid/:postid/gallery'
      }
    ]
  },
  async redirects () {
    return [
      {
        source: '/map',
        destination: '/maps',
        permanent: true
      },
      {
        source: '/areas/:uuid*',
        destination: '/area/:uuid*',
        permanent: true
      },
      {
        source: '/climbs/:uuid*',
        destination: '/climb/:uuid*',
        permanent: true
      },
      {
        source: '/crag/:uuid',
        destination: '/area/:uuid/',
        permanent: true
      },
      {
        source: '/u2/:username',
        destination: '/u/:username/ticks',
        permanent: true
      },
      {
        source: '/blog',
        destination: 'https://openbeta.substack.com/',
        permanent: false
      },
      {
        source: '/blog/openbeta-vs-mountain-project-vs-thecrag',
        destination: 'https://openbeta.substack.com/p/openbeta-vs-mountainproject-vs-thecrag',
        permanent: false
      },
      {
        source: '/partner-with-us',
        destination: '/Become-OpenBeta-Partner-Dec-2024.pdf',
        permanent: false
      }
    ]
  },
  experimental: {
    optimizePackageImports: ['@phosphor-icons/react']
  },
  cacheHandler: require.resolve('./cache-handler.mjs'),
  // cache-handler.mjs always provides a handler (Redis, or an in-memory fallback
  // when Redis isn't configured/reachable), so Next's own default in-memory layer
  // would just be redundant on top of it.
  cacheMaxMemorySize: 0
}
