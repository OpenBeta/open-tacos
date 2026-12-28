/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import * as Auth0 from 'auth0'
import { auth0Client } from '../../../../../js/auth/mobile'
import { POST } from '../route'

jest.mock('auth0', () => {
  class AuthApiError extends Error {
    statusCode: number
    error_description: string
    constructor (message: string, statusCode = 401, errorDescription = '') {
      super(message)
      this.statusCode = statusCode
      this.error_description = errorDescription
    }
  }
  return { AuthApiError }
})

jest.mock('../../../../../js/auth/withMobileAuth', () => ({
  withMobileAuth: (handler: unknown) => handler
}))

jest.mock('../../../../../js/auth/mobile', () => ({
  isNullOrEmpty: (str: string | null | undefined) => str == null || str.trim() === '',
  auth0Client: { oauth: { refreshTokenGrant: jest.fn() } }
}))

const mockedRefreshTokenGrant = auth0Client.oauth.refreshTokenGrant as jest.Mock

type MockAuth0ErrorConstructor = new(message: string, statusCode?: number, errorDescription?: string) => Error

function createAuth0Error (message: string, statusCode = 401, errorDescription = ''): Error {
  const Constructor = Auth0.AuthApiError as unknown as MockAuth0ErrorConstructor
  return new Constructor(message, statusCode, errorDescription)
}

function buildRequest (body: unknown): NextRequest {
  return new NextRequest('http://localhost:3000/api/mobile/refreshToken', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  })
}

describe('POST /api/mobile/refreshToken', () => {
  let consoleErrorSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  it('returns 400 for malformed JSON', async () => {
    const req = new NextRequest('http://localhost:3000/api/mobile/refreshToken', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: 'not-json'
    })

    const res = await POST(req)

    expect(res.status).toBe(400)
    expect(await res.json()).toHaveProperty('error')
    expect(mockedRefreshTokenGrant).not.toHaveBeenCalled()
  })

  it('returns 400 when refreshToken is empty', async () => {
    const res = await POST(buildRequest({ refreshToken: '  ' }))

    expect(res.status).toBe(400)
    expect(await res.json()).toHaveProperty('error')
    expect(mockedRefreshTokenGrant).not.toHaveBeenCalled()
  })

  it('refreshes tokens via Auth0 refresh token grant', async () => {
    mockedRefreshTokenGrant.mockResolvedValue({
      status: 200,
      data: { access_token: 'new-access', refresh_token: 'new-refresh' }
    })

    const res = await POST(buildRequest({ refreshToken: 'old-refresh' }))

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      access_token: 'new-access',
      refresh_token: 'new-refresh'
    })
    expect(mockedRefreshTokenGrant).toHaveBeenCalledWith({
      refresh_token: 'old-refresh',
      scope: expect.stringContaining('offline_access'),
      audience: 'https://api.openbeta.io'
    })
  })

  it('maps Auth0 API errors to their status and description', async () => {
    mockedRefreshTokenGrant.mockRejectedValue(createAuth0Error('Invalid grant', 403, 'Invalid refresh token'))

    const res = await POST(buildRequest({ refreshToken: 'expired-refresh' }))

    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ error: 'Invalid refresh token' })
  })

  it('returns 401 for unexpected refresh errors', async () => {
    mockedRefreshTokenGrant.mockRejectedValue(new Error('network down'))

    const res = await POST(buildRequest({ refreshToken: 'refresh' }))

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Unexpected auth error' })
  })
})
