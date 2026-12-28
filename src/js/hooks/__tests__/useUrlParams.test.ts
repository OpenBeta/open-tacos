import { renderHook } from '@testing-library/react'
import { usePathname, useSearchParams } from 'next/navigation'
import { useUrlParams } from '../useUrlParams'

jest.mock('next/navigation', () => ({
  usePathname: jest.fn(),
  useSearchParams: jest.fn()
}))

const mockedUsePathname = usePathname as jest.Mock
const mockedUseSearchParams = useSearchParams as jest.Mock

describe('useUrlParams', () => {
  beforeEach(() => {
    mockedUsePathname.mockReturnValue('/maps')
    mockedUseSearchParams.mockReturnValue(new URLSearchParams())
  })

  it('returns just the pathname when there are no params', () => {
    const { result } = renderHook(() => useUrlParams())

    expect(result.current.toUrl({ camera: null, areaId: null })).toBe('/maps')
  })

  it('serializes areaId and camera params into the query', () => {
    const { result } = renderHook(() => useUrlParams())

    expect(result.current.toUrl({ camera: null, areaId: 'area-1' }))
      .toBe('/maps?areaId=area-1')

    const camera = {
      zoom: 12.3,
      center: { lat: 45.123456, lng: -122.987654 }
    }
    expect(result.current.toUrl({ camera, areaId: null }))
      .toBe('/maps?camera=13/45.12346/-122.98765')
    expect(result.current.toUrl({ camera, areaId: 'area-1' }))
      .toBe('/maps?camera=13/45.12346/-122.98765&areaId=area-1')
  })

  it('parses valid camera and areaId params from the URL', () => {
    mockedUseSearchParams.mockReturnValue(new URLSearchParams(
      'camera=13/45.12346/-122.98765&areaId=area-1'
    ))
    const { result } = renderHook(() => useUrlParams())

    expect(result.current.fromUrl()).toEqual({
      camera: {
        zoom: 13,
        center: { lat: 45.12346, lng: -122.98765 }
      },
      areaId: 'area-1'
    })
  })

  it('returns nulls for missing or invalid URL params', () => {
    mockedUseSearchParams.mockReturnValue(new URLSearchParams('camera=bad/not-a-lat/1'))
    const { result } = renderHook(() => useUrlParams())
    expect(result.current.fromUrl()).toEqual({ camera: null, areaId: null })

    mockedUseSearchParams.mockReturnValue(new URLSearchParams())
    const empty = renderHook(() => useUrlParams())
    expect(empty.result.current.fromUrl()).toEqual({ camera: null, areaId: null })
  })
})
