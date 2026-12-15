/**
 * @jest-environment node
 */
import { getClient } from '../../graphql/ServerClient'
import { updateUser } from '../ManagementClient'
import { initializeUserInDB } from '../initializeUserInDb'

jest.mock('../../graphql/ServerClient', () => ({
  getClient: jest.fn(() => ({
    query: jest.fn(),
    mutate: jest.fn()
  }))
}))

jest.mock('../../graphql/gql/users', () => ({
  MUTATION_UPDATE_PROFILE: 'MUTATION_UPDATE_PROFILE',
  QUERY_GET_USERNAME_BY_UUID: 'QUERY_GET_USERNAME_BY_UUID'
}))

jest.mock('../ManagementClient', () => ({
  updateUser: jest.fn()
}))

const mockedGetClient = getClient as jest.Mock
const serverClient = mockedGetClient.mock.results[0].value as {
  query: jest.Mock
  mutate: jest.Mock
}
const mockedUpdateUser = updateUser as jest.Mock

const baseParams = {
  auth0UserId: 'auth0|1',
  accessToken: 'access-token',
  userUuid: 'user-uuid',
  username: 'climber',
  email: 'climber@example.com',
  avatar: 'https://example.com/avatar.jpg'
}

describe('initializeUserInDB', () => {
  let consoleLogSpy: jest.SpyInstance

  beforeEach(() => {
    serverClient.query.mockReset()
    serverClient.mutate.mockReset()
    mockedUpdateUser.mockReset()
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleLogSpy.mockRestore()
  })

  it('returns false without creating when the user already exists', async () => {
    serverClient.query.mockResolvedValue({
      data: { getUsername: { username: 'climber' } }
    })

    await expect(initializeUserInDB(baseParams)).resolves.toBe(false)

    expect(serverClient.query).toHaveBeenCalledWith({
      query: 'QUERY_GET_USERNAME_BY_UUID',
      variables: { userUuid: 'user-uuid' },
      fetchPolicy: 'no-cache'
    })
    expect(serverClient.mutate).not.toHaveBeenCalled()
    expect(mockedUpdateUser).not.toHaveBeenCalled()
  })

  it('creates the profile and marks the auth0 user initialized on success', async () => {
    serverClient.query.mockResolvedValue({ data: { getUsername: null } })
    serverClient.mutate.mockResolvedValue({ data: { updateUserProfile: true } })
    mockedUpdateUser.mockResolvedValue({})

    await expect(initializeUserInDB(baseParams)).resolves.toBe(true)

    expect(serverClient.mutate).toHaveBeenCalledWith({
      mutation: 'MUTATION_UPDATE_PROFILE',
      variables: {
        userUuid: 'user-uuid',
        username: 'climber',
        email: 'climber@example.com',
        avatar: 'https://example.com/avatar.jpg'
      },
      context: {
        headers: {
          authorization: 'Bearer access-token'
        }
      },
      fetchPolicy: 'no-cache'
    })
    expect(mockedUpdateUser).toHaveBeenCalledWith('auth0|1', { initializedDb: true })
  })

  it('returns false when the profile update mutation fails', async () => {
    serverClient.query.mockResolvedValue({ data: {} })
    serverClient.mutate.mockResolvedValue({ data: { updateUserProfile: false } })

    await expect(initializeUserInDB(baseParams)).resolves.toBe(false)
    expect(mockedUpdateUser).not.toHaveBeenCalled()
  })

  it('returns false when marking the auth0 user initialized fails', async () => {
    serverClient.query.mockResolvedValue({ data: { getUsername: null } })
    serverClient.mutate.mockResolvedValue({ data: { updateUserProfile: true } })
    mockedUpdateUser.mockRejectedValue(new Error('Auth0 unavailable'))

    await expect(initializeUserInDB(baseParams)).resolves.toBe(false)
    expect(consoleLogSpy).toHaveBeenCalledWith('Error initializing user in db')
  })
})
