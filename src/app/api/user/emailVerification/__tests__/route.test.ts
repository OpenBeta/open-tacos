/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'
import { sendEmailVerification } from '../../../../../js/auth/ManagementClient'
import { GET, POST } from '../route'

jest.mock('jose', () => ({
  jwtVerify: jest.fn()
}))

jest.mock('../../../../../Config', () => ({
  AUTH_CONFIG_SERVER: {
    nextauthSecret: 'test-nextauth-secret'
  }
}))

jest.mock('../../../../../js/auth/ManagementClient', () => ({
  sendEmailVerification: jest.fn()
}))

const mockedJwtVerify = jwtVerify as jest.Mock
const mockedSendEmailVerification = sendEmailVerification as jest.Mock

function buildRequest (method: string, token?: string): NextRequest {
  const query = token == null ? '' : `?token=${encodeURIComponent(token)}`
  return new NextRequest(`http://localhost:3000/api/user/emailVerification${query}`, { method })
}

describe('/api/user/emailVerification', () => {
  let consoleErrorSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  it('GET verifies a valid token', async () => {
    mockedJwtVerify.mockResolvedValue({ payload: { sub: 'auth0|1' } })

    const res = await GET(buildRequest('GET', 'valid-token'))

    expect(res.status).toBe(200)
    expect(mockedJwtVerify).toHaveBeenCalledWith('valid-token', Buffer.from('test-nextauth-secret'))
  })

  it('GET returns 503 when the token is invalid', async () => {
    mockedJwtVerify.mockRejectedValue(new Error('invalid token'))

    const res = await GET(buildRequest('GET', 'bad-token'))

    expect(res.status).toBe(503)
    expect(consoleErrorSpy).toHaveBeenCalled()
  })

  it('GET returns 200 without verifying when no token is supplied', async () => {
    const res = await GET(buildRequest('GET'))

    expect(res.status).toBe(200)
    expect(mockedJwtVerify).not.toHaveBeenCalled()
  })

  it('POST verifies the token and sends a verification email', async () => {
    mockedJwtVerify.mockResolvedValue({ payload: { sub: 'auth0|1' } })

    const res = await POST(buildRequest('POST', 'valid-token'))

    expect(res.status).toBe(200)
    expect(mockedSendEmailVerification).toHaveBeenCalledWith('auth0|1')
  })

  it('POST returns 503 when the token is invalid', async () => {
    mockedJwtVerify.mockRejectedValue(new Error('invalid token'))

    const res = await POST(buildRequest('POST', 'bad-token'))

    expect(res.status).toBe(503)
    expect(mockedSendEmailVerification).not.toHaveBeenCalled()
  })

  it('POST returns 503 when no token is supplied', async () => {
    const res = await POST(buildRequest('POST'))

    expect(res.status).toBe(503)
    expect(mockedSendEmailVerification).not.toHaveBeenCalled()
  })
})
