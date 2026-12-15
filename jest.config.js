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

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async
module.exports = createJestConfig(customJestConfig)
