/**
 * @jest-environment node
 */
import axios from 'axios'
import Auth0Provider from 'next-auth/providers/auth0'
import { initializeUserInDB } from '../../../../../js/auth/initializeUserInDb'
import { UserRole } from '../../../../../js/types/User'
import { authOptions } from '../authOptions'

jest.mock('axios', () => ({
  __esModule: true,
  default: { request: jest.fn() }
}))

jest.mock('next-auth/providers/auth0', () => ({
  __esModule: true,
  default: jest.fn((config: unknown) => config)
}))

jest.mock('../../../../../Config', () => ({
  AUTH_CONFIG_SERVER: {
    issuer: 'https://auth.example.com',
    clientId: 'web-client-id',
    clientSecret: 'web-client-secret',
    mgmtClientId: 'mgmt-client-id',
    mgmtClientSecret: 'mgmt-client-secret',
    mgmtClientAudience: 'https://auth.example.com/api/v2/',
    nextauthSecret: 'test-nextauth-secret'
  }
}))

jest.mock('../../../../../js/auth/initializeUserInDb', () => ({
  initializeUserInDB: jest.fn()
}))

const mockedAxiosRequest = (axios.request as jest.Mock)
const mockedInitializeUserInDb = initializeUserInDB as jest.Mock
const providerConfig = (Auth0Provider as jest.Mock).mock.calls[0][0]

type Callback = (params: any) => Promise<any>
const jwtCallback = authOptions.callbacks?.jwt as unknown as Callback
const sessionCallback = authOptions.callbacks?.session as unknown as Callback

const USER_METADATA_CLAIM = 'https://tacos.openbeta.io/user_metadata'
const ROLES_CLAIM = 'https://tacos.openbeta.io/roles'

const futureEpochSeconds = (): number => Math.floor(Date.now() / 1000) + 3600

describe('authOptions', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedAxiosRequest.mockReset()
    mockedInitializeUserInDb.mockReset()
  })

  it('configures the Auth0 provider with client credentials and API scopes', () => {
    expect(providerConfig).toEqual({
      clientId: 'web-client-id',
      clientSecret: 'web-client-secret',
      issuer: 'https://auth.example.com',
      authorization: {
        params: {
          audience: 'https://api.openbeta.io',
          scope: expect.stringContaining('offline_access')
        }
      },
      client: {
        token_endpoint_auth_method: 'client_secret_basic'
      }
    })
  })

  it('maps Auth0 user metadata and roles into the token on first login', async () => {
    mockedInitializeUserInDb.mockResolvedValue(true)
    const account = {
      access_token: 'access-token',
      refresh_token: 'refresh-token',
      expires_at: futureEpochSeconds()
    }
    const profile = {
      sub: 'auth0|123',
      [USER_METADATA_CLAIM]: { uuid: 'user-uuid', nick: 'climber', initializedDb: false },
      [ROLES_CLAIM]: ['editor', 'user_admin']
    }

    const token = await jwtCallback({ token: {}, account, profile, user: undefined })

    expect(token.accessToken).toBe('access-token')
    expect(token.refreshToken).toBe('refresh-token')
    expect(token.expiresAt).toBe(account.expires_at)
    expect(token.id).toBe('auth0|123')
    expect(token.userMetadata.roles).toEqual([UserRole.EDITOR, UserRole.USER_ADMIN])
    expect(token.userMetadata.initializedDb).toBe(true)
    expect(mockedInitializeUserInDb).toHaveBeenCalledWith({
      auth0UserId: 'auth0|123',
      accessToken: 'access-token',
      username: 'climber',
      userUuid: 'user-uuid',
      avatar: undefined,
      email: undefined
    })
  })

  it('leaves roles empty when the Auth0 roles claim is missing', async () => {
    const account = {
      access_token: 'access-token',
      refresh_token: 'refresh-token',
      expires_at: futureEpochSeconds()
    }
    const profile = {
      sub: 'auth0|123',
      [USER_METADATA_CLAIM]: { uuid: 'user-uuid', nick: 'climber', initializedDb: true }
    }

    const token = await jwtCallback({ token: {}, account, profile, user: undefined })

    expect(token.userMetadata.roles).toEqual([])
    expect(mockedInitializeUserInDb).not.toHaveBeenCalled()
  })

  it('does not mark the user initialized when DB initialization returns false', async () => {
    mockedInitializeUserInDb.mockResolvedValue(false)
    const account = {
      access_token: 'access-token',
      refresh_token: 'refresh-token',
      expires_at: futureEpochSeconds()
    }
    const profile = {
      sub: 'auth0|123',
      [USER_METADATA_CLAIM]: { uuid: 'user-uuid', nick: 'climber', initializedDb: false }
    }

    const token = await jwtCallback({ token: {}, account, profile, user: undefined })

    expect(token.userMetadata.initializedDb).toBe(false)
  })

  it('throws when Auth0 auth data is incomplete', async () => {
    await expect(jwtCallback({
      token: {},
      account: undefined,
      profile: undefined,
      user: undefined
    })).rejects.toThrow('Invalid auth data')
  })

  it('refreshes an expired access token silently', async () => {
    const now = Math.floor(Date.now() / 1000)
    mockedAxiosRequest.mockResolvedValue({
      data: {
        access_token: 'new-access-token',
        refresh_token: 'new-refresh-token',
        expires_in: 3600
      }
    })
    const token = {
      accessToken: 'old-access-token',
      refreshToken: 'old-refresh-token',
      expiresAt: now - 10,
      userMetadata: { uuid: 'user-uuid', nick: 'climber', initializedDb: true }
    }

    const result = await jwtCallback({
      token,
      account: undefined,
      profile: undefined,
      user: undefined
    })

    expect(mockedAxiosRequest).toHaveBeenCalledWith({
      method: 'POST',
      url: 'https://auth.example.com/oauth/token',
      headers: { 'content-type': 'application/json' },
      data: JSON.stringify({
        grant_type: 'refresh_token',
        client_id: 'web-client-id',
        client_secret: 'web-client-secret',
        refresh_token: 'old-refresh-token'
      })
    })
    expect(result.accessToken).toBe('new-access-token')
    expect(result.refreshToken).toBe('new-refresh-token')
    expect(result.expiresAt).toBeGreaterThanOrEqual(now + 3590)
  })

  it('throws when the refresh token response is missing data', async () => {
    mockedAxiosRequest.mockResolvedValue({ data: {} })
    const token = {
      accessToken: 'old-access-token',
      refreshToken: 'old-refresh-token',
      expiresAt: Math.floor(Date.now() / 1000) - 10,
      userMetadata: { uuid: 'user-uuid', nick: 'climber', initializedDb: true }
    }

    await expect(jwtCallback({
      token,
      account: undefined,
      profile: undefined,
      user: undefined
    })).rejects.toThrow('Missing data in refresh token flow')
  })

  it('copies token metadata and tokens onto the session', async () => {
    const userMetadata = { uuid: 'user-uuid', nick: 'climber', roles: [] }
    const session = { user: {} }
    const token = {
      userMetadata,
      accessToken: 'access-token',
      id: 'auth0|123'
    }

    const result = await sessionCallback({ session, token, user: undefined })

    expect(result.user.metadata).toEqual(userMetadata)
    expect(result.accessToken).toBe('access-token')
    expect(result.id).toBe('auth0|123')
  })

  it.each([
    ['metadata is missing', {}],
    ['uuid is missing', { userMetadata: { nick: 'climber' } }],
    ['nick is missing', { userMetadata: { uuid: 'user-uuid' } }]
  ])('throws when session token %s', async (_label, token) => {
    await expect(sessionCallback({
      session: { user: {} },
      token,
      user: undefined
    })).rejects.toThrow('Missing user uuid and nickname from Auth provider')
  })
})
