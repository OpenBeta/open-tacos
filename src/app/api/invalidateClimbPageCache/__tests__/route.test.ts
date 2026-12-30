/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { revalidateTag } from 'next/cache'
import { GET } from '../route'

jest.mock('next/cache', () => ({
  revalidateTag: jest.fn()
}))

const mockedRevalidateTag = revalidateTag as jest.Mock
const VALID_UUID = '9e2f1c84-4c55-4f0c-a2b4-0e961b9d6f3a'

describe('GET /api/invalidateClimbPageCache', () => {
  beforeEach(() => {
    mockedRevalidateTag.mockReset()
  })

  it('revalidates the climb cache tag for a valid uuid', async () => {
    const res = await GET(new NextRequest(
      `http://localhost:3000/api/invalidateClimbPageCache?uuid=${VALID_UUID}`
    ))

    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toEqual({ message: 'OK' })
    expect(mockedRevalidateTag).toHaveBeenCalledWith(`climbId=${VALID_UUID}`, 'max')
  })

  it('returns an error message without revalidating when uuid is missing or invalid', async () => {
    const missing = await GET(new NextRequest('http://localhost:3000/api/invalidateClimbPageCache'))
    expect(await missing.json()).toEqual({ message: 'Missing uuid in query string' })

    const invalid = await GET(new NextRequest(
      'http://localhost:3000/api/invalidateClimbPageCache?uuid=not-a-uuid'
    ))
    expect(await invalid.json()).toEqual({ message: 'Missing uuid in query string' })
    expect(mockedRevalidateTag).not.toHaveBeenCalled()
  })
})
