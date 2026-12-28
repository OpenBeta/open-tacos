/**
 * @jest-environment node
 */
import nextConfig from '../../../next.config.js'

interface HeaderRule {
  source: string
  headers: Array<{ key: string, value: string }>
}

describe('next.config cache headers', () => {
  it('does not set long-lived browser cache headers on area and climb pages', async () => {
    const config = nextConfig as { headers?: () => Promise<HeaderRule[]> }
    const rules = typeof config.headers === 'function' ? await config.headers() : []

    for (const source of ['/area/:id*', '/climb/:id*']) {
      const matchingRules = rules.filter(rule => rule.source === source)
      for (const rule of matchingRules) {
        const cacheControl = rule.headers.find(header => header.key.toLowerCase() === 'cache-control')
        if (cacheControl != null) {
          expect(cacheControl.value).not.toMatch(/max-age=(?:[1-9]\d{3,})/)
        }
      }
    }
  })
})
