/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'

import { UserRole } from '../../../../../js/types'
import { updateUser } from '../../../../../js/auth/ManagementClient'
import { POST } from '../route'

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
  updateUser: jest.fn()
}))

const mockedGetServerSession = getServerSession as jest.Mock
const mockedUpdateUser = updateUser as jest.Mock

describe('POST /api/basecamp/user', () => {
  let consoleLogSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleLogSpy.mockRestore()
  })

  function mockAdminSession (): void {
    mockedGetServerSession.mockResolvedValue({
      user: { metadata: { roles: [UserRole.USER_ADMIN] } }
    })
  }

  it('returns 401 for a non-admin session', async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { metadata: { roles: [UserRole.EDITOR] } }
    })

    const res = await POST(new NextRequest('http://localhost:3000/api/basecamp/user?userId=auth0%7C1'))

    expect(res.status).toBe(401)
    expect(mockedUpdateUser).not.toHaveBeenCalled()
  })

  it('returns 400 when userId is missing', async () => {
    mockAdminSession()

    const res = await POST(new NextRequest('http://localhost:3000/api/basecamp/user'))

    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: "Missing 'userId' in query string" })
    expect(mockedUpdateUser).not.toHaveBeenCalled()
  })

  it('returns 400 when no update fields are supplied', async () => {
    mockAdminSession()

    const res = await POST(new NextRequest('http://localhost:3000/api/basecamp/user?userId=auth0%7C1'))

    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'No data to update' })
    expect(mockedUpdateUser).not.toHaveBeenCalled()
  })

  it('updates org admin area ids and returns updated metadata', async () => {
    mockAdminSession()
    const updated = { user_id: 'auth0|1', user_metadata: { orgAdminOrgIds: ['org-1', 'org-2'] } }
    mockedUpdateUser.mockResolvedValue(updated)

    const res = await POST(new NextRequest(
      'http://localhost:3000/api/basecamp/user?userId=auth0%7C1&orgAdminOrgIds=org-1&orgAdminOrgIds=org-2'
    ))

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual(updated)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(mockedUpdateUser).toHaveBeenCalledWith('auth0|1', {
      orgAdminOrgIds: ['org-1', 'org-2']
    })
  })

  it('returns 500 when updating auth0 metadata fails', async () => {
    mockAdminSession()
    mockedUpdateUser.mockRejectedValue(new Error('Auth0 failure'))

    const res = await POST(new NextRequest(
      'http://localhost:3000/api/basecamp/user?userId=auth0%7C1&orgAdminOrgIds=org-1'
    ))

    expect(res.status).toBe(500)
    expect(consoleLogSpy).toHaveBeenCalled()
  })
})
