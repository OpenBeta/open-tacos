import { redirect } from 'next/navigation'
import AreaMapPage from '../page'

jest.mock('next/navigation', () => ({
  redirect: jest.fn(() => { throw new Error('redirect') })
}))

describe('area map link', () => {
  it('redirects to the map with the selected area', async () => {
    await expect(AreaMapPage({ params: Promise.resolve({ id: 'area-123' }) })).rejects.toThrow('redirect')
    expect(redirect).toHaveBeenCalledWith('/maps?areaId=area-123')
  })

  it('encodes the area ID as a single query parameter', async () => {
    await expect(AreaMapPage({ params: Promise.resolve({ id: 'a&b' }) })).rejects.toThrow('redirect')
    expect(redirect).toHaveBeenCalledWith('/maps?areaId=a%26b')
  })
})
