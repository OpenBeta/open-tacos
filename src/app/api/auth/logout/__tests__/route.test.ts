/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'

describe('GET /api/auth/logout', () => {
  const ORIGINAL_DOMAIN = process.env.AUTH0_DOMAIN
  const ORIGINAL_CLIENT_ID = process.env.AUTH0_CLIENT_ID
  let GET: typeof import('../route').GET

  beforeAll(async () => {
    process.env.AUTH0_DOMAIN = 'https://auth.example.com'
    process.env.AUTH0_CLIENT_ID = 'web-client-123'
    jest.resetModules()
    ;({ GET } = await import('../route'))
  })

  afterAll(() => {
    if (ORIGINAL_DOMAIN == null) delete process.env.AUTH0_DOMAIN
    else process.env.AUTH0_DOMAIN = ORIGINAL_DOMAIN
    if (ORIGINAL_CLIENT_ID == null) delete process.env.AUTH0_CLIENT_ID
    else process.env.AUTH0_CLIENT_ID = ORIGINAL_CLIENT_ID
  })

  it('redirects to Auth0 logout with client_id when no referer is present', async () => {
    const res = await GET(new NextRequest('http://localhost:3000/api/auth/logout'))

    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe('https://auth.example.com/v2/logout?client_id=web-client-123')
  })

  it('includes only the referer origin as returnTo in the logout redirect', async () => {
    const res = await GET(new NextRequest('http://localhost:3000/api/auth/logout', {
      headers: { referer: 'https://openbeta.io/climb/123?foo=bar' }
    }))

    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe(
      'https://auth.example.com/v2/logout?returnTo=https%3A%2F%2Fopenbeta.io&client_id=web-client-123'
    )
  })
})
