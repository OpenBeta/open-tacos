import { toast } from 'react-toastify'
import { graphqlClient } from '../../graphql/Client'
import useUserProfileCmd from '../useUserProfileCmd'

jest.mock('react-toastify', () => ({
  toast: {
    error: jest.fn(),
    info: jest.fn()
  }
}))

jest.mock('awesome-debounce-promise', () => ({
  __esModule: true,
  default: (fn: unknown) => fn
}))

jest.mock('../../graphql/Client', () => ({
  graphqlClient: {
    query: jest.fn(),
    mutate: jest.fn()
  }
}))

jest.mock('../../graphql/gql/users', () => ({
  MUTATION_UPDATE_PROFILE: 'MUTATION_UPDATE_PROFILE',
  QUERY_GET_USERNAME_BY_UUID: 'QUERY_GET_USERNAME_BY_UUID',
  QUERY_DOES_USERNAME_EXIST: 'QUERY_DOES_USERNAME_EXIST',
  QUERY_GET_USER_PUBLIC_PAGE: 'QUERY_GET_USER_PUBLIC_PAGE',
  QUERY_GET_USER_PUBLIC_PROFILE_BY_UUID: 'QUERY_GET_USER_PUBLIC_PROFILE_BY_UUID'
}))

const queryMock = graphqlClient.query as jest.Mock
const mutateMock = graphqlClient.mutate as jest.Mock
const toastErrorMock = toast.error as jest.Mock

describe('useUserProfileCmd', () => {
  let consoleErrorSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  it('gets a username by user uuid and handles query failures', async () => {
    const username = { username: 'climber_1', lastUpdated: new Date('2026-01-01') }
    queryMock.mockResolvedValue({ data: { getUsername: username } })
    const cmd = useUserProfileCmd({ accessToken: 'token' })

    await expect(cmd.getUsernameById({ userUuid: 'user-1' })).resolves.toEqual(username)
    expect(queryMock).toHaveBeenCalledWith({
      query: 'QUERY_GET_USERNAME_BY_UUID',
      variables: { userUuid: 'user-1' },
      fetchPolicy: 'no-cache'
    })

    queryMock.mockRejectedValue(new Error('network'))
    await expect(cmd.getUsernameById({ userUuid: 'user-1' })).resolves.toBeNull()
    expect(toastErrorMock).toHaveBeenCalledWith(
      'Unexpected error.  If the problem persists please notify support@openbeta.io.'
    )
  })

  it('updates a username with the bearer access token', async () => {
    mutateMock.mockResolvedValue({ data: { updateUserProfile: true } })
    const cmd = useUserProfileCmd({ accessToken: 'token-123' })

    await expect(cmd.updateUsername({
      userUuid: 'user-1',
      username: 'new_name'
    })).resolves.toBe(true)
    expect(mutateMock).toHaveBeenCalledWith({
      mutation: 'MUTATION_UPDATE_PROFILE',
      variables: { userUuid: 'user-1', username: 'new_name' },
      context: { headers: { authorization: 'Bearer token-123' } },
      fetchPolicy: 'no-cache'
    })

    mutateMock.mockResolvedValue({ data: {} })
    await expect(cmd.updateUsername({
      userUuid: 'user-1',
      username: 'other_name'
    })).resolves.toBe(false)
  })

  it('checks whether a username exists and returns error on failure', async () => {
    queryMock.mockResolvedValue({ data: { usernameExists: true } })
    const cmd = useUserProfileCmd({})

    await expect(cmd.doesUsernameExist('climber_1')).resolves.toBe(true)
    expect(queryMock).toHaveBeenCalledWith({
      query: 'QUERY_DOES_USERNAME_EXIST',
      variables: { username: 'climber_1' },
      fetchPolicy: 'no-cache'
    })

    queryMock.mockRejectedValue(new Error('network'))
    await expect(cmd.doesUsernameExist('climber_1')).resolves.toBe('error')
  })

  it('fetches public page and public profile data', async () => {
    const page = { profile: { username: 'climber_1' }, media: {} }
    const profile = { username: 'climber_1', displayName: 'Climber' }
    queryMock
      .mockResolvedValueOnce({ data: { getUserPublicPage: page } })
      .mockResolvedValueOnce({ data: { getUserPublicProfileByUuid: profile } })
    const cmd = useUserProfileCmd({})

    await expect(cmd.getUserPublicPage('climber_1')).resolves.toEqual(page)
    await expect(cmd.getUserPublicProfileByUuid('user-1')).resolves.toEqual(profile)
    expect(queryMock).toHaveBeenNthCalledWith(1, {
      query: 'QUERY_GET_USER_PUBLIC_PAGE',
      variables: { username: 'climber_1' },
      fetchPolicy: 'no-cache'
    })
    expect(queryMock).toHaveBeenNthCalledWith(2, {
      query: 'QUERY_GET_USER_PUBLIC_PROFILE_BY_UUID',
      variables: { userUuid: 'user-1' },
      fetchPolicy: 'no-cache'
    })
  })

  it('updates only supplied public profile fields and handles failures', async () => {
    mutateMock.mockResolvedValue({ data: { updateUserProfile: true } })
    const cmd = useUserProfileCmd({ accessToken: 'token-123' })

    await expect(cmd.updatePublicProfileCmd({
      userUuid: 'user-1',
      displayName: 'Climber',
      bio: undefined,
      website: 'https://example.com',
      avatar: undefined
    })).resolves.toBe(true)

    expect(mutateMock).toHaveBeenCalledWith({
      mutation: 'MUTATION_UPDATE_PROFILE',
      variables: {
        userUuid: 'user-1',
        displayName: 'Climber',
        website: 'https://example.com'
      },
      context: { headers: { authorization: 'Bearer token-123' } },
      fetchPolicy: 'no-cache'
    })

    mutateMock.mockResolvedValue({ data: { updateUserProfile: false } })
    await expect(cmd.updatePublicProfileCmd({ userUuid: 'user-1' })).resolves.toBe(false)

    mutateMock.mockRejectedValue(new Error('network'))
    await expect(cmd.updatePublicProfileCmd({ userUuid: 'user-1' })).resolves.toBe(false)
    expect(consoleErrorSpy).toHaveBeenCalled()
  })
})
