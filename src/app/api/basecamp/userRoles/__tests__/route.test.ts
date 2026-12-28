/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'

import { UserRole } from '../../../../../js/types'
import { getUserRoles, setUserRoles } from '../../../../../js/auth/ManagementClient'
import { GET, POST } from '../route'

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
  getUserRoles: jest.fn(),
  setUserRoles: jest.fn()
}))

const mockedGetServerSession = getServerSession as jest.Mock
const mockedGetUserRoles = getUserRoles as jest.Mock
const mockedSetUserRoles = setUserRoles as jest.Mock

describe('/api/basecamp/userRoles', () => {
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

  function mockNonAdminSession (): void {
    mockedGetServerSession.mockResolvedValue({
      user: { metadata: { roles: [UserRole.EDITOR] } }
    })
  }

  describe('GET', () => {
    it('returns 401 for a non-admin', async () => {
      mockNonAdminSession()

      const res = await GET(new NextRequest('http://localhost:3000/api/basecamp/userRoles?userId=auth0%7C1'))

      expect(res.status).toBe(401)
      expect(mockedGetUserRoles).not.toHaveBeenCalled()
    })

    it('returns 400 when userId is missing', async () => {
      mockAdminSession()

      const res = await GET(new NextRequest('http://localhost:3000/api/basecamp/userRoles'))

      expect(res.status).toBe(400)
      expect(await res.json()).toEqual({ error: "Missing 'userId' in query string" })
    })

    it('returns role data for the requested user', async () => {
      mockAdminSession()
      const roles = [{ id: 'rol_1', name: 'editor' }]
      mockedGetUserRoles.mockResolvedValue({ data: roles })

      const res = await GET(new NextRequest('http://localhost:3000/api/basecamp/userRoles?userId=auth0%7C1'))

      expect(res.status).toBe(200)
      expect(await res.json()).toEqual(roles)
      expect(res.headers.get('cache-control')).toBe('no-store')
      expect(mockedGetUserRoles).toHaveBeenCalledWith('auth0|1')
    })

    it('returns 500 when fetching roles fails', async () => {
      mockAdminSession()
      mockedGetUserRoles.mockRejectedValue(new Error('Auth0 failure'))

      const res = await GET(new NextRequest('http://localhost:3000/api/basecamp/userRoles?userId=auth0%7C1'))

      expect(res.status).toBe(500)
      expect(consoleLogSpy).toHaveBeenCalled()
    })
  })

  describe('POST', () => {
    it('returns 401 for a non-admin', async () => {
      mockNonAdminSession()

      const res = await POST(new NextRequest(
        'http://localhost:3000/api/basecamp/userRoles?userId=auth0%7C1&roles=editor',
        { method: 'POST' }
      ))

      expect(res.status).toBe(401)
      expect(mockedSetUserRoles).not.toHaveBeenCalled()
    })

    it('returns 400 when userId is missing', async () => {
      mockAdminSession()

      const res = await POST(new NextRequest(
        'http://localhost:3000/api/basecamp/userRoles?roles=editor',
        { method: 'POST' }
      ))

      expect(res.status).toBe(400)
      expect(await res.json()).toEqual({ error: "Missing 'userId' in query string" })
    })

    it('returns 400 when roles are missing', async () => {
      mockAdminSession()

      const res = await POST(new NextRequest(
        'http://localhost:3000/api/basecamp/userRoles?userId=auth0%7C1',
        { method: 'POST' }
      ))

      expect(res.status).toBe(400)
      expect(await res.json()).toEqual({ error: "Missing 'roles' in query string" })
      expect(mockedSetUserRoles).not.toHaveBeenCalled()
    })

    it('updates multiple roles and returns 200', async () => {
      mockAdminSession()
      mockedSetUserRoles.mockResolvedValue(undefined)

      const res = await POST(new NextRequest(
        'http://localhost:3000/api/basecamp/userRoles?userId=auth0%7C1&roles=editor&roles=user_admin',
        { method: 'POST' }
      ))

      expect(res.status).toBe(200)
      expect(mockedSetUserRoles).toHaveBeenCalledWith('auth0|1', ['editor', 'user_admin'])
    })

    it('returns 500 when updating roles fails', async () => {
      mockAdminSession()
      mockedSetUserRoles.mockRejectedValue(new Error('Auth0 failure'))

      const res = await POST(new NextRequest(
        'http://localhost:3000/api/basecamp/userRoles?userId=auth0%7C1&roles=editor',
        { method: 'POST' }
      ))

      expect(res.status).toBe(500)
      expect(consoleLogSpy).toHaveBeenCalled()
    })
  })
})
