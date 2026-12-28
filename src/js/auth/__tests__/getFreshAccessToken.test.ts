import { getSession } from 'next-auth/react'
import { getFreshAccessToken } from '../getFreshAccessToken'

jest.mock('next-auth/react', () => ({
  getSession: jest.fn()
}))

const mockedGetSession = getSession as jest.Mock

describe('getFreshAccessToken', () => {
  beforeEach(() => {
    mockedGetSession.mockReset()
  })

  it('returns the access token from a fresh session', async () => {
    mockedGetSession.mockResolvedValue({ accessToken: 'fresh-token' })

    await expect(getFreshAccessToken('stale-token')).resolves.toBe('fresh-token')
    expect(mockedGetSession).toHaveBeenCalledTimes(1)
  })

  it('falls back to the previous token when the session has no access token', async () => {
    mockedGetSession.mockResolvedValue(null)

    await expect(getFreshAccessToken('fallback-token')).resolves.toBe('fallback-token')
  })

  it('falls back to the previous token when fetching the session fails', async () => {
    mockedGetSession.mockRejectedValue(new Error('network down'))

    await expect(getFreshAccessToken('fallback-token')).resolves.toBe('fallback-token')
  })

  it('defaults the fallback token to an empty string', async () => {
    mockedGetSession.mockResolvedValue({})

    await expect(getFreshAccessToken()).resolves.toBe('')
  })
})
