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

describe('GET /api/invalidateHomePageCache', () => {
  beforeEach(() => {
    mockedRevalidateTag.mockReset()
  })

  it('revalidates the home feed cache tag', async () => {
    const res = await GET(new NextRequest('http://localhost:3000/api/invalidateHomePageCache'))

    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toEqual({ message: 'OK' })
    expect(mockedRevalidateTag).toHaveBeenCalledWith('home-feed', 'max')
  })
})
