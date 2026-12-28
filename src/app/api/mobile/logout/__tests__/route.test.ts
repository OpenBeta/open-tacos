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
const originalFetch = global.fetch

function buildRequest (body: unknown, token?: string): NextRequest {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (token != null) headers.authorization = `Bearer ${token}`
  return new NextRequest('http://localhost:3000/api/mobile/logout', {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  })
}

describe('POST /api/mobile/logout', () => {
  let consoleErrorSpy: jest.SpyInstance
  let fetchMock: jest.Mock

  beforeEach(() => {
    jest.clearAllMocks()
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    fetchMock = jest.fn()
    global.fetch = fetchMock as unknown as typeof fetch
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  afterAll(() => {
    global.fetch = originalFetch
  })

  it('returns 401 when the Authorization header is missing', async () => {
    const req = new NextRequest('http://localhost:3000/api/mobile/logout', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken: 'refresh' })
    })

    const res = await POST(req)

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Unauthorized - Invalid access token' })
    expect(mockedJwtVerify).not.toHaveBeenCalled()
  })

  it('returns 401 for a non-Bearer Authorization header', async () => {
    const req = new NextRequest('http://localhost:3000/api/mobile/logout', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Basic abc'
      },
      body: JSON.stringify({ refreshToken: 'refresh' })
    })

    const res = await POST(req)

    expect(res.status).toBe(401)
    expect(mockedJwtVerify).not.toHaveBeenCalled()
  })

  it('returns 401 when the access token fails verification', async () => {
    mockedJwtVerify.mockRejectedValue(new Error('jwt expired'))

    const res = await POST(buildRequest({ refreshToken: 'refresh' }, 'bad-token'))

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Unauthorized - Invalid access token' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('returns 400 when refreshToken is missing or empty', async () => {
    mockedJwtVerify.mockResolvedValue({ payload: { sub: 'auth0|1' } })

    const res = await POST(buildRequest({ refreshToken: '   ' }, 'valid-token'))

    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Invalid payload' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('verifies the token and revokes the refresh token at Auth0', async () => {
    mockedJwtVerify.mockResolvedValue({ payload: { sub: 'auth0|1' } })
    fetchMock.mockResolvedValue({ ok: true, status: 200 })

    const res = await POST(buildRequest({ refreshToken: 'refresh-token' }, 'valid-token'))

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ success: true })
    expect(mockedJwtVerify).toHaveBeenCalledWith('valid-token', 'mock-jwks', {
      issuer: 'https://auth.example.com/',
      audience: 'https://api.openbeta.io'
    })
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/oauth\/revoke$/),
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: 'mobile-client-id',
          client_secret: 'mobile-client-secret',
          token: 'refresh-token'
        })
      })
    )
  })

  it('propagates Auth0 revoke errors', async () => {
    mockedJwtVerify.mockResolvedValue({ payload: { sub: 'auth0|1' } })
    fetchMock.mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: 'invalid_grant' })
    })

    const res = await POST(buildRequest({ refreshToken: 'refresh-token' }, 'valid-token'))

    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: { error: 'invalid_grant' } })
  })

  it('returns 500 when the Auth0 revoke request throws', async () => {
    mockedJwtVerify.mockResolvedValue({ payload: { sub: 'auth0|1' } })
    fetchMock.mockRejectedValue(new Error('network down'))

    const res = await POST(buildRequest({ refreshToken: 'refresh-token' }, 'valid-token'))

    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'Failed to revoke token' })
  })
})
