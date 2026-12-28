/**
 * @jest-environment node
 */
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { jwtVerify } from 'jose'

import { withUserAuth, PREDEFINED_HEADERS } from '../withUserAuth'

jest.mock('next-auth', () => ({
  getServerSession: jest.fn()
}))

jest.mock('jose', () => ({
  createRemoteJWKSet: jest.fn(() => jest.fn()),
  jwtVerify: jest.fn()
}))

jest.mock('../../../app/api/auth/[...nextauth]/authOptions', () => ({
  authOptions: {}
}))

jest.mock('../../../Config', () => ({
  AUTH_CONFIG_SERVER: {
    issuer: 'https://auth.example.com',
    clientId: 'web-client-id'
  }
}))

const mockedGetServerSession = getServerSession as jest.Mock
const mockedJwtVerify = jwtVerify as jest.Mock

const USER_METADATA_CLAIM = 'https://tacos.openbeta.io/user_metadata'

describe('withUserAuth', () => {
  let consoleErrorSpy: jest.SpyInstance

  beforeEach(() => {
    mockedGetServerSession.mockReset()
    mockedJwtVerify.mockReset()
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  it('passes through and sets headers for a cookie-based session', async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { metadata: { uuid: 'session-user-uuid' } },
      id: 'auth0|session-user',
      accessToken: 'session-access-token'
    })
    const handler = jest.fn(async (req: NextRequest) => NextResponse.json({
      uuid: req.headers.get(PREDEFINED_HEADERS.user_uuid),
      auth0Id: req.headers.get(PREDEFINED_HEADERS.auth0_id),
      accessToken: req.headers.get(PREDEFINED_HEADERS.access_token)
    }))
    const wrapped = withUserAuth(handler)
    const req = new NextRequest('http://localhost:3000/api/test')

    const res = await wrapped(req)

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      uuid: 'session-user-uuid',
      auth0Id: 'auth0|session-user',
      accessToken: 'session-access-token'
    })
    expect(handler).toHaveBeenCalledWith(req)
    expect(mockedJwtVerify).not.toHaveBeenCalled()
  })

  it('verifies a Bearer token when no session cookie is present', async () => {
    mockedGetServerSession.mockResolvedValue(null)
    mockedJwtVerify.mockResolvedValue({
      payload: {
        sub: 'auth0|mobile-user',
        [USER_METADATA_CLAIM]: { uuid: 'mobile-user-uuid' }
      }
    })
    const handler = jest.fn(async (req: NextRequest) => NextResponse.json({
      uuid: req.headers.get(PREDEFINED_HEADERS.user_uuid),
      auth0Id: req.headers.get(PREDEFINED_HEADERS.auth0_id),
      accessToken: req.headers.get(PREDEFINED_HEADERS.access_token)
    }))
    const wrapped = withUserAuth(handler)
    const req = new NextRequest('http://localhost:3000/api/test', {
      headers: { authorization: 'Bearer mobile-token' }
    })

    const res = await wrapped(req)

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      uuid: 'mobile-user-uuid',
      auth0Id: 'auth0|mobile-user',
      accessToken: 'mobile-token'
    })
    expect(mockedJwtVerify).toHaveBeenCalledWith('mobile-token', expect.anything(), {
      issuer: 'https://auth.example.com/',
      audience: ['https://api.openbeta.io', 'web-client-id']
    })
    expect(handler).toHaveBeenCalledWith(req)
  })

  it('returns 401 when there is no session and no Authorization header', async () => {
    mockedGetServerSession.mockResolvedValue(null)
    const handler = jest.fn(async (_req: NextRequest) => NextResponse.json({ ok: true }))
    const wrapped = withUserAuth(handler)
    const req = new NextRequest('http://localhost:3000/api/test')

    const res = await wrapped(req)

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Unauthorized - Authentication required' })
    expect(handler).not.toHaveBeenCalled()
  })

  it('returns 401 when a Bearer token is missing the user UUID claim', async () => {
    mockedGetServerSession.mockResolvedValue(null)
    mockedJwtVerify.mockResolvedValue({ payload: { sub: 'auth0|mobile-user' } })
    const handler = jest.fn(async (_req: NextRequest) => NextResponse.json({ ok: true }))
    const wrapped = withUserAuth(handler)
    const req = new NextRequest('http://localhost:3000/api/test', {
      headers: { authorization: 'Bearer missing-uuid-token' }
    })

    const res = await wrapped(req)

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Unauthorized - Missing user UUID in token' })
    expect(handler).not.toHaveBeenCalled()
  })

  it('returns 401 when Bearer token verification fails', async () => {
    mockedGetServerSession.mockResolvedValue(null)
    mockedJwtVerify.mockRejectedValue(new Error('invalid signature'))
    const handler = jest.fn(async (_req: NextRequest) => NextResponse.json({ ok: true }))
    const wrapped = withUserAuth(handler)
    const req = new NextRequest('http://localhost:3000/api/test', {
      headers: { authorization: 'Bearer invalid-token' }
    })

    const res = await wrapped(req)

    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Unauthorized - Invalid token' })
    expect(handler).not.toHaveBeenCalled()
  })
})
