/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'
import { POST } from '../route'

jest.mock('jose', () => ({
  createRemoteJWKSet: jest.fn(() => 'mock-jwks'),
  jwtVerify: jest.fn()
}))

jest.mock('../../../../../Config', () => ({
  AUTH_CONFIG_SERVER: {
    clientId: 'mobile-client-id',
    clientSecret: 'mobile-client-secret',
    issuer: 'https://auth.example.com'
  }
}))

jest.mock('../../../../../js/auth/mobile', () => ({
  isNullOrEmpty: (str: string | null | undefined) => str == null || str.trim() === ''
}))

const mockedJwtVerify = jwtVerify as jest.Mock

function buildRequest (body: unknown, token = 'valid-token'): NextRequest {
  return new NextRequest('http://localhost:3000/api/mobile/logout', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${token}`
    },
    body: JSON.stringify(body)
  })
}

describe('mobile logout Auth0 revoke URL regression (#1504)', () => {
  const originalFetch = global.fetch
  let fetchMock: jest.Mock

  beforeEach(() => {
    jest.clearAllMocks()
    mockedJwtVerify.mockResolvedValue({ payload: { sub: 'auth0|1' } })
    fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200 })
    global.fetch = fetchMock as unknown as typeof fetch
  })

  afterAll(() => {
    global.fetch = originalFetch
  })

  it('posts the refresh token to issuer/oauth/revoke with a slash separator', async () => {
    const res = await POST(buildRequest({ refreshToken: 'refresh-token' }))

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ success: true })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(
      'https://auth.example.com/oauth/revoke',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
    )
    const [, options] = fetchMock.mock.calls[0]
    expect(JSON.parse(options.body)).toEqual({
      client_id: 'mobile-client-id',
      client_secret: 'mobile-client-secret',
      token: 'refresh-token'
    })
  })
})
