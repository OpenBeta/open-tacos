/**
 * @jest-environment node
 */
import { NextRequest, NextResponse } from 'next/server'
import useUserProfileCmd from '../../../../../js/hooks/useUserProfileCmd'
import { GET } from '../route'

jest.mock('../../../../../js/auth/withUserAuth', () => ({
  withUserAuth: (handler: unknown) => handler,
  PREDEFINED_HEADERS: {
    user_uuid: 'x-openbeta-user-uuid',
    auth0_id: 'x-auth0-userid',
    access_token: 'x-auth0-access-token'
  }
}))

jest.mock('../../../../../js/hooks/useUserProfileCmd', () => ({
  __esModule: true,
  default: jest.fn()
}))

const mockedUseUserProfileCmd = useUserProfileCmd as jest.Mock

function buildRequest (headers: Record<string, string> = {}): NextRequest {
  return new NextRequest('http://localhost:3000/api/user/me', { headers })
}

const AUTH_HEADERS = {
  'x-openbeta-user-uuid': 'user-123',
  'x-auth0-access-token': 'access-token'
}

describe('GET /api/user/me', () => {
  const ORIGINAL_BASE_URL = process.env.NEXT_PUBLIC_BASE_URL

  beforeAll(() => {
    process.env.NEXT_PUBLIC_BASE_URL = 'https://staging.example.com'
  })

  afterAll(() => {
    if (ORIGINAL_BASE_URL == null) delete process.env.NEXT_PUBLIC_BASE_URL
    else process.env.NEXT_PUBLIC_BASE_URL = ORIGINAL_BASE_URL
  })

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('returns 500 when required auth headers are missing', async () => {
    const res = await GET(buildRequest())

    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'Internal Server Error' })
    expect(mockedUseUserProfileCmd).not.toHaveBeenCalled()
  })

  it('redirects to the user profile page when a username is found', async () => {
    const getUsernameById = jest.fn().mockResolvedValue({ username: 'climber_1' })
    mockedUseUserProfileCmd.mockReturnValue({ getUsernameById })

    const res = await GET(buildRequest(AUTH_HEADERS))

    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe('https://staging.example.com/u/climber_1')
    expect(mockedUseUserProfileCmd).toHaveBeenCalledWith({ accessToken: 'access-token' })
    expect(getUsernameById).toHaveBeenCalledWith({ userUuid: 'user-123' })
  })

  it('rewrites to / when the user has no username', async () => {
    mockedUseUserProfileCmd.mockReturnValue({
      getUsernameById: jest.fn().mockResolvedValue({ username: null })
    })
    const rewriteSpy = jest.spyOn(NextResponse, 'rewrite')
      .mockReturnValue(NextResponse.json({ rewritten: true }))

    const res = await GET(buildRequest(AUTH_HEADERS))

    expect(res.status).toBe(200)
    expect(rewriteSpy).toHaveBeenCalledWith('/')
    rewriteSpy.mockRestore()
  })

  it('rewrites to / when looking up the username fails', async () => {
    mockedUseUserProfileCmd.mockReturnValue({
      getUsernameById: jest.fn().mockRejectedValue(new Error('profile unavailable'))
    })
    const rewriteSpy = jest.spyOn(NextResponse, 'rewrite')
      .mockReturnValue(NextResponse.json({ rewritten: true }))

    const res = await GET(buildRequest(AUTH_HEADERS))

    expect(res.status).toBe(200)
    expect(rewriteSpy).toHaveBeenCalledWith('/')
    rewriteSpy.mockRestore()
  })
})
