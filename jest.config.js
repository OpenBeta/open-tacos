const nextEnv = require('@next/env')

const nextJest = require('next/jest')

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files in your test environment
  dir: './'
})

// Add any custom config to be passed to Jest
const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/src/js/setupTests.ts'],
  testEnvironment: 'jest-environment-jsdom',
  testPathIgnorePatterns: [
    '/node_modules/',
    // Shared test fixtures/helpers — imported by tests, not test suites themselves.
    '<rootDir>/src/components/media/__tests__/data.ts',
    '<rootDir>/src/components/editor/__tests__/FormHelper.tsx',
    '<rootDir>/src/components/ui/form/__tests__/FormHelper.tsx'
  ],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/__tests__/**',
    '!src/**/*.test.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/js/setupTests.ts',
    '!src/tests/**'
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text-summary', 'json-summary', 'lcov']
}

const projectDir = process.cwd()
nextEnv.loadEnvConfig(projectDir)

// next-intl, react-markdown and the autolink packages are ESM-only. next/jest ignores all of
// node_modules and only lets a project append more ignore rules, so replace the
// list here and compile just that set. This does not affect the Next build.
const esmPackages = '/node_modules/(?!(@formatjs/|@schummar/|intl-messageformat/|next-intl/|use-intl/|@ungap/structured-clone/|bail/|ccount/|character-|comma-separated-tokens/|decode-named-character-reference/|devlop/|escape-string-regexp/|estree-util-is-identifier-name/|hast-util-|html-url-attributes/|is-alphabetical/|is-alphanumerical/|is-decimal/|is-hexadecimal/|is-plain-obj/|longest-streak/|mdast-util-|micromark|parse-entities/|property-information/|react-markdown/|remark-|space-separated-tokens/|stringify-entities/|trim-lines/|trough/|unified/|unist-util-|vfile|zwitch/))'

module.exports = async () => {
  const config = await createJestConfig(customJestConfig)()
  config.transformIgnorePatterns = [
    esmPackages,
    '^.+\\.module\\.(css|sass|scss)$'
  ]
  return config
}
