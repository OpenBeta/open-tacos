import { ReactNode, type JSX } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react'
import { SWRConfig } from 'swr'
import { useSession } from 'next-auth/react'
import { graphqlClient } from '../../graphql/Client'
import useMyProfileUrl from '../useMyProfileUrl'

jest.mock('next-auth/react', () => ({
  useSession: jest.fn()
}))

jest.mock('../../graphql/Client', () => ({
  graphqlClient: { query: jest.fn() }
}))

const mockedUseSession = useSession as jest.Mock
const mockedQuery = graphqlClient.query as jest.Mock

const wrapper = ({ children }: { children: ReactNode }): JSX.Element => (
  <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0, shouldRetryOnError: false }}>{children}</SWRConfig>
)

const flushPromises = async (): Promise<void> => {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 0))
  })
}

const signInAs = (uuid: string, nick: string): void => {
  mockedUseSession.mockReturnValue({
    status: 'authenticated',
    data: { user: { metadata: { uuid, nick } } }
  })
}

describe('useMyProfileUrl', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('falls back to /api/user/me without looking up a username when signed out', () => {
    mockedUseSession.mockReturnValue({ status: 'unauthenticated', data: null })

    const { result } = renderHook(() => useMyProfileUrl(), { wrapper })

    expect(result.current).toBe('/api/user/me')
    expect(mockedQuery).not.toHaveBeenCalled()
  })

  it('links directly to the profile of the current username looked up by uuid', async () => {
    signInAs('user-uuid', 'old_name')
    mockedQuery.mockResolvedValue({ data: { getUsername: { userUuid: 'user-uuid', username: 'new_name' } } })

    const { result } = renderHook(() => useMyProfileUrl(), { wrapper })

    expect(result.current).toBe('/api/user/me')
    await waitFor(() => expect(result.current).toBe('/u/new_name'))
    expect(mockedQuery).toHaveBeenCalledWith(expect.objectContaining({
      variables: { userUuid: 'user-uuid' },
      fetchPolicy: 'no-cache'
    }))
  })

  it('keeps the /api/user/me fallback when the user has no username', async () => {
    signInAs('user-uuid', 'old_name')
    mockedQuery.mockResolvedValue({ data: { getUsername: null } })

    const { result } = renderHook(() => useMyProfileUrl(), { wrapper })

    await waitFor(() => expect(mockedQuery).toHaveBeenCalled())
    await flushPromises()
    expect(result.current).toBe('/api/user/me')
  })

  it('keeps the /api/user/me fallback when the lookup fails', async () => {
    signInAs('user-uuid', 'old_name')
    mockedQuery.mockRejectedValue(new Error('network error'))

    const { result } = renderHook(() => useMyProfileUrl(), { wrapper })

    await waitFor(() => expect(mockedQuery).toHaveBeenCalled())
    await flushPromises()
    expect(result.current).toBe('/api/user/me')
  })
})
