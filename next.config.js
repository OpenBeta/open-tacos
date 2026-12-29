const path = require('path')

// @openbeta/sandbag's package.json declares "type": "module" but its "require" export
// condition (dist/index.js) is actually CommonJS. Turbopack takes that at face value and
// evaluates it as ESM, silently producing empty exports (e.g. GradeScales.EWBANK is
// undefined at runtime). Alias straight to the real ESM build to sidestep the broken
// require condition. Webpack (Next 15) never hit this because it detects CJS heuristically.
const sandbagEsmPath = path.join(path.dirname(require.resolve('@openbeta/sandbag')), 'sandbag.esm.js')

module.exports = {
  // Railway builds and runs this via docker/Dockerfile (see railway.toml), which serves the
  // standalone output via `node server.js`. Don't use `next start`/`yarn dev` against a build
  // made with this config — Next 16 refuses to run `next start` when output is "standalone".
  output: 'standalone',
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
    resolveAlias: {
      '@openbeta/sandbag': sandbagEsmPath
    }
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
