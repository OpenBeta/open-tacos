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
  auth0Client: { oauth: { passwordGrant: jest.fn() } }
}))

const mockedPasswordGrant = auth0Client.oauth.passwordGrant as jest.Mock

type MockAuth0ErrorConstructor = new(message: string, statusCode?: number, errorDescription?: string) => Error

function createAuth0Error (message: string, statusCode = 401, errorDescription = ''): Error {
  const Constructor = Auth0.AuthApiError as unknown as MockAuth0ErrorConstructor
  return new Constructor(message, statusCode, errorDescription)
}

function buildRequest (body: unknown): NextRequest {
  return new NextRequest('http://localhost:3000/api/mobile/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  })
}

describe('POST /api/mobile/login', () => {
  let consoleErrorSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  it('returns 400 for malformed JSON', async () => {
    const req = new NextRequest('http://localhost:3000/api/mobile/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: 'not-json'
    })

    const res = await POST(req)

    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Unexpected error' })
    expect(mockedPasswordGrant).not.toHaveBeenCalled()
  })

  it('returns 400 when username or password is missing', async () => {
    const res = await POST(buildRequest({ username: 'climber', password: '   ' }))

    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Unexpected error' })
    expect(mockedPasswordGrant).not.toHaveBeenCalled()
  })

  it('exchanges username/password for tokens via Auth0 password grant', async () => {
    mockedPasswordGrant.mockResolvedValue({
      status: 200,
      data: { access_token: 'access-token', refresh_token: 'refresh-token' }
    })

    const res = await POST(buildRequest({ username: 'climber', password: 'secret' }))

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      access_token: 'access-token',
      refresh_token: 'refresh-token'
    })
    expect(mockedPasswordGrant).toHaveBeenCalledWith({
      username: 'climber',
      password: 'secret',
      scope: expect.stringContaining('offline_access'),
      audience: 'https://api.openbeta.io',
      realm: 'Username-Password-Authentication'
    })
  })

  it('maps Auth0 API errors to their status and description', async () => {
    mockedPasswordGrant.mockRejectedValue(createAuth0Error('Bad credentials', 403, 'Wrong email or password'))

    const res = await POST(buildRequest({ username: 'climber', password: 'wrong' }))

    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ error: 'Wrong email or password' })
  })

  it('returns 401 for unexpected login errors', async () => {
    mockedPasswordGrant.mockRejectedValue(new Error('network down'))

    const res = await POST(buildRequest({ username: 'climber', password: 'secret' }))

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Unexpected auth error' })
  })
})
