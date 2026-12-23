/**
 * @jest-environment node
 */
import { ManagementClient as Auth0MgmtClient } from 'auth0'
import {
  auth0ManagementClient,
  getAllUsersMetadata,
  getUserRoles,
  sendEmailVerification,
  setUserRoles,
  updateUser
} from '../ManagementClient'

jest.mock('../../../Config', () => ({
  AUTH_CONFIG_SERVER: {
    mgmtClientId: 'mgmt-client-id',
    mgmtClientSecret: 'mgmt-client-secret',
    mgmtClientAudience: 'https://auth.example.com/api/v2/',
    issuer: 'https://auth.example.com',
    clientId: 'web-client-id',
    nextauthSecret: 'test-secret'
  }
}))

jest.mock('auth0', () => ({
  ManagementClient: jest.fn().mockImplementation(() => ({
    users: {
      getAll: jest.fn(),
      getRoles: jest.fn(),
      deleteRoles: jest.fn(),
      assignRoles: jest.fn(),
      update: jest.fn()
    },
    jobs: {
      verifyEmail: jest.fn()
    }
  }))
}))

const usersApi = auth0ManagementClient.users as unknown as {
  getAll: jest.Mock
  getRoles: jest.Mock
  deleteRoles: jest.Mock
  assignRoles: jest.Mock
  update: jest.Mock
}
const jobsApi = auth0ManagementClient.jobs as unknown as { verifyEmail: jest.Mock }
const initialConstructorArg = (Auth0MgmtClient as jest.Mock).mock.calls[0]?.[0] as Record<string, unknown>

describe('ManagementClient', () => {
  beforeEach(() => {
    usersApi.getAll.mockReset()
    usersApi.getRoles.mockReset()
    usersApi.deleteRoles.mockReset()
    usersApi.assignRoles.mockReset()
    usersApi.update.mockReset()
    jobsApi.verifyEmail.mockReset()
  })

  it('constructs the Auth0 management client from server config', () => {
    expect(initialConstructorArg).toEqual({
      domain: 'auth.example.com',
      clientId: 'mgmt-client-id',
      clientSecret: 'mgmt-client-secret',
      audience: 'https://auth.example.com/api/v2/'
    })
  })

  it('queries auth0 users with the default metadata filter and pagination', async () => {
    const data = { users: [{ user_id: 'auth0|1' }], total: 1 }
    usersApi.getAll.mockResolvedValue({ data })

    const result = await getAllUsersMetadata({ page: 1, connectionType: 'auth0' })

    expect(result).toEqual(data)
    expect(usersApi.getAll).toHaveBeenCalledWith({
      q: 'user_metadata.uuid=* AND user_id=auth0*',
      page: 1,
      per_page: 50,
      search_engine: 'v3',
      include_totals: true
    })
  })

  it('adds email and connection filters to the search query', async () => {
    usersApi.getAll.mockResolvedValue({ data: { users: [], total: 0 } })

    await getAllUsersMetadata({
      page: 2,
      connectionType: 'email',
      email: 'climber@example.com'
    })

    expect(usersApi.getAll).toHaveBeenCalledWith({
      q: 'user_metadata.uuid=* AND email=*climber@example.com* AND user_id=email*',
      page: 2,
      per_page: 50,
      search_engine: 'v3',
      include_totals: true
    })
  })

  it('omits the metadata filter for legacy user queries', async () => {
    usersApi.getAll.mockResolvedValue({ data: { users: [], total: 0 } })

    await getAllUsersMetadata({ page: 1, connectionType: 'auth0', legacy: true })

    expect(usersApi.getAll).toHaveBeenCalledWith({
      q: ' AND user_id=auth0*',
      page: 1,
      per_page: 50,
      search_engine: 'v3',
      include_totals: true
    })
  })

  it('rejects unsupported connection types without calling Auth0', async () => {
    await expect(getAllUsersMetadata({
      page: 1,
      connectionType: 'sms'
    })).rejects.toThrow('Invalid type.  Expect auth0 or email.')
    expect(usersApi.getAll).not.toHaveBeenCalled()
  })

  it('sends a verification email using the configured client id', async () => {
    jobsApi.verifyEmail.mockResolvedValue(undefined)

    await sendEmailVerification('auth0|1')

    expect(jobsApi.verifyEmail).toHaveBeenCalledWith({
      user_id: 'auth0|1',
      client_id: 'web-client-id'
    })
  })

  it('retrieves assigned roles for a user', async () => {
    const response = { data: [{ id: 'rol_1', name: 'editor' }] }
    usersApi.getRoles.mockResolvedValue(response)

    const result = await getUserRoles('auth0|1')

    expect(result).toEqual(response)
    expect(usersApi.getRoles).toHaveBeenCalledWith({
      id: 'auth0|1',
      page: 0,
      per_page: 50
    })
  })

  it('removes stale role ids and assigns requested roles', async () => {
    usersApi.getRoles.mockResolvedValue({
      data: [
        { id: 'rol_1', name: 'editor' },
        { id: 'rol_2', name: 'user_admin' }
      ]
    })
    usersApi.deleteRoles.mockResolvedValue(undefined)
    usersApi.assignRoles.mockResolvedValue(undefined)

    await setUserRoles('auth0|1', ['editor'])

    expect(usersApi.deleteRoles).toHaveBeenCalledWith(
      { id: 'auth0|1' },
      { roles: ['rol_2'] }
    )
    expect(usersApi.assignRoles).toHaveBeenCalledWith(
      { id: 'auth0|1' },
      { roles: ['rol_1'] }
    )
  })

  it('does not remove roles when every current role is requested', async () => {
    usersApi.getRoles.mockResolvedValue({
      data: [{ id: 'rol_1', name: 'editor' }]
    })
    usersApi.assignRoles.mockResolvedValue(undefined)

    await setUserRoles('auth0|1', ['editor'])

    expect(usersApi.deleteRoles).not.toHaveBeenCalled()
    expect(usersApi.assignRoles).toHaveBeenCalledWith(
      { id: 'auth0|1' },
      { roles: ['rol_1'] }
    )
  })

  it('skips malformed role entries and skips assignment when no role matches', async () => {
    usersApi.getRoles.mockResolvedValue({
      data: [
        { id: 'rol_9', name: 'viewer' },
        { id: null, name: 'editor' },
        { id: 'rol_3', name: null }
      ]
    })
    usersApi.deleteRoles.mockResolvedValue(undefined)

    await setUserRoles('auth0|1', ['editor'])

    expect(usersApi.deleteRoles).toHaveBeenCalledWith(
      { id: 'auth0|1' },
      { roles: ['rol_9'] }
    )
    expect(usersApi.assignRoles).not.toHaveBeenCalled()
  })

  it('updates user metadata and returns the updated Auth0 user', async () => {
    const updated = { user_id: 'auth0|1', email: 'climber@example.com' }
    usersApi.update.mockResolvedValue({ data: updated })
    const metadata = { initializedDb: true }

    const result = await updateUser('auth0|1', metadata)

    expect(result).toEqual(updated)
    expect(usersApi.update).toHaveBeenCalledWith(
      { id: 'auth0|1' },
      { user_metadata: metadata }
    )
  })
})
