/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'

import { UserRole } from '../../../../../js/types'
import { migratePasswordlessUser } from '../../../../../js/auth/ManagementClient'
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
  migratePasswordlessUser: jest.fn()
}))

const mockedGetServerSession = getServerSession as jest.Mock
const mockedMigratePasswordlessUser = migratePasswordlessUser as jest.Mock

describe('GET /api/basecamp/migrate', () => {
  let consoleErrorSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    mockedGetServerSession.mockResolvedValue({
      user: { metadata: { roles: [UserRole.USER_ADMIN] } }
    })
    mockedMigratePasswordlessUser.mockResolvedValue(undefined)
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  it('returns 401 for a non-admin session', async () => {
    mockedGetServerSession.mockResolvedValue({
      user: { metadata: { roles: [UserRole.EDITOR] } }
    })

    const res = await GET(new NextRequest('http://localhost:3000/api/basecamp/migrate?id=email%7C1'))

    expect(res.status).toBe(401)
    expect(mockedMigratePasswordlessUser).not.toHaveBeenCalled()
  })

  it('returns 400 when the user id is missing', async () => {
    const res = await GET(new NextRequest('http://localhost:3000/api/basecamp/migrate'))

    expect(res.status).toBe(400)
    expect(mockedMigratePasswordlessUser).not.toHaveBeenCalled()
  })

  it('migrates the passwordless user for an admin', async () => {
    const res = await GET(new NextRequest('http://localhost:3000/api/basecamp/migrate?id=email%7C1'))

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ message: 'OK' })
    expect(mockedMigratePasswordlessUser).toHaveBeenCalledWith('email|1')
  })

  it('returns 503 when migration fails', async () => {
    mockedMigratePasswordlessUser.mockRejectedValue(new Error('Auth0 unavailable'))

    const res = await GET(new NextRequest('http://localhost:3000/api/basecamp/migrate?id=email%7C1'))

    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({
      message: 'Unexpected error: Auth0 unavailable',
      errorCode: 2
    })
    expect(consoleErrorSpy).toHaveBeenCalled()
  })
})
