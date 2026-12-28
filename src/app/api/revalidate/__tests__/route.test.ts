/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { revalidatePath } from 'next/cache'
import { checkUsername } from '../../../../js/utils'
import { GET } from '../route'

jest.mock('next/cache', () => ({
  revalidatePath: jest.fn()
}))

jest.mock('../../../../js/auth/withUserAuth', () => ({
  withUserAuth: (handler: unknown) => handler
}))

jest.mock('../../../../js/utils', () => ({
  checkUsername: jest.fn()
}))

const mockedRevalidatePath = revalidatePath as jest.Mock
const mockedCheckUsername = checkUsername as jest.Mock

describe('GET /api/revalidate', () => {
  beforeEach(() => {
    mockedRevalidatePath.mockReset()
    mockedCheckUsername.mockReset()
  })

  it('revalidates a valid username profile path', async () => {
    mockedCheckUsername.mockReturnValue(true)

    const res = await GET(new NextRequest('http://localhost:3000/api/revalidate?u=climber_1'))

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ revalidated: true })
    expect(mockedCheckUsername).toHaveBeenCalledWith('climber_1')
    expect(mockedRevalidatePath).toHaveBeenCalledWith('/u/climber_1')
  })

  it('URL-encodes usernames when revalidating profile paths', async () => {
    mockedCheckUsername.mockReturnValue(true)

    const res = await GET(new NextRequest('http://localhost:3000/api/revalidate?u=climber%20name'))

    expect(res.status).toBe(200)
    expect(mockedRevalidatePath).toHaveBeenCalledWith('/u/climber%20name')
  })

  it('does not revalidate an invalid username', async () => {
    mockedCheckUsername.mockReturnValue(false)

    const res = await GET(new NextRequest('http://localhost:3000/api/revalidate?u=bad%20name'))

    expect(await res.json()).toEqual({ revalidated: false })
    expect(mockedRevalidatePath).not.toHaveBeenCalled()
  })

  it('revalidates the allowed edit page', async () => {
    const res = await GET(new NextRequest('http://localhost:3000/api/revalidate?page=%2Fedit'))

    expect(await res.json()).toEqual({ revalidated: true })
    expect(mockedRevalidatePath).toHaveBeenCalledWith('/edit')
  })

  it('ignores disallowed pages and requests without parameters', async () => {
    const disallowed = await GET(new NextRequest('http://localhost:3000/api/revalidate?page=%2Fadmin'))
    expect(await disallowed.json()).toEqual({ revalidated: false })

    const empty = await GET(new NextRequest('http://localhost:3000/api/revalidate'))
    expect(await empty.json()).toEqual({ revalidated: false })
    expect(mockedRevalidatePath).not.toHaveBeenCalled()
  })

  it('revalidates both profile and edit page when both are supplied', async () => {
    mockedCheckUsername.mockReturnValue(true)

    const res = await GET(new NextRequest(
      'http://localhost:3000/api/revalidate?u=climber_1&page=%2Fedit'
    ))

    expect(await res.json()).toEqual({ revalidated: true })
    expect(mockedRevalidatePath).toHaveBeenCalledTimes(2)
    expect(mockedRevalidatePath).toHaveBeenCalledWith('/u/climber_1')
    expect(mockedRevalidatePath).toHaveBeenCalledWith('/edit')
  })

  it('returns 500 when revalidation throws', async () => {
    mockedCheckUsername.mockReturnValue(true)
    mockedRevalidatePath.mockImplementation(() => {
      throw new Error('cache unavailable')
    })

    const res = await GET(new NextRequest('http://localhost:3000/api/revalidate?u=climber_1'))

    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'Error revalidating page' })
  })
})
