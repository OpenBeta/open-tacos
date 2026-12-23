/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'

import { UserRole } from '../../../../../js/types'
import { getAllUsersMetadata } from '../../../../../js/auth/ManagementClient'
import { GET } from '../route'

jest.mock('next-auth', () => ({
  getServerSession: jest.fn()
}))

jest.mock('../../../auth/[...nextauth]/authOptions', () => ({
  authOptions: {}
}))

jest.mock('../../../../../js/auth/withUserAuth', () => ({
  withUserAuth: (handler: unknown) => handler
}))

jest.mock('../../../../../js/auth/ManagementClient', () => ({
  getAllUsersMetadata: jest.fn()
}))

const mockedGetServerSession = getServerSession as jest.Mock
const mockedGetAllUsersMetadata = getAllUsersMetadata as jest.Mock

describe('GET /api/basecamp/users', () => {
  let consoleLogSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleLogSpy.mockRestore()
  })

  it('returns user metadata for an admin with default pagination and connection type', async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { metadata: { roles: [UserRole.USER_ADMIN] } }
    })
    const users = { users: [{ user_id: 'auth0|1' }], total: 1 }
    mockedGetAllUsersMetadata.mockResolvedValue(users)

    const res = await GET(new NextRequest('http://localhost:3000/api/basecamp/users'))

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual(users)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(mockedGetAllUsersMetadata).toHaveBeenCalledWith({
      page: 1,
      connectionType: 'auth0',
      email: undefined
    })
  })

  it('passes page, connection type and email filters through to Auth0', async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { metadata: { roles: [UserRole.USER_ADMIN] } }
    })
    mockedGetAllUsersMetadata.mockResolvedValue({ users: [], total: 0 })

    await GET(new NextRequest(
      'http://localhost:3000/api/basecamp/users?page=3&type=email&email=climber%40example.com'
    ))

    expect(mockedGetAllUsersMetadata).toHaveBeenCalledWith({
      page: 3,
      connectionType: 'email',
      email: 'climber@example.com'
    })
  })

  it('returns 401 for a non-admin session', async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { metadata: { roles: [UserRole.EDITOR] } }
    })

    const res = await GET(new NextRequest('http://localhost:3000/api/basecamp/users'))

    expect(res.status).toBe(401)
    expect(mockedGetAllUsersMetadata).not.toHaveBeenCalled()
  })

  it('returns 401 when there is no session', async () => {
    mockedGetServerSession.mockResolvedValue(null)

    const res = await GET(new NextRequest('http://localhost:3000/api/basecamp/users'))

    expect(res.status).toBe(401)
    expect(mockedGetAllUsersMetadata).not.toHaveBeenCalled()
  })

  it('returns 500 when fetching users fails', async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { metadata: { roles: [UserRole.USER_ADMIN] } }
    })
    mockedGetAllUsersMetadata.mockRejectedValue(new Error('Auth0 unavailable'))

    const res = await GET(new NextRequest('http://localhost:3000/api/basecamp/users'))

    expect(res.status).toBe(500)
    expect(consoleLogSpy).toHaveBeenCalled()
  })
})
