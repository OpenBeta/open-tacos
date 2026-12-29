import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { getArea } from '../../../js/graphql/getArea'
import { FullScreenMap } from '../components/FullScreenMap'
import { ProfileMenu } from '../components/ProfileMenu'
import MapPage, { dynamic as pageDynamic } from '../maps/page'
import MapsRootLayout, { metadata as mapsMetadata } from '../layout'
import { mapMockState, resetMapMockState } from '../../../tests/mapsMocks'

let mockGlobalMapProps: any
let mockSearchParams = new URLSearchParams()
const mockReplace = jest.fn()
const mockFromUrl = jest.fn()
const mockToUrl = jest.fn()

jest.mock('../../../js/graphql/getArea', () => ({ getArea: jest.fn(async () => await new Promise(() => {})) }))

jest.mock('../../../components/maps/GlobalMap', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    __esModule: true,
    GlobalMap: (props: any) => {
      mockGlobalMapProps = props
      return React.createElement('div', { 'data-testid': 'global-map' }, props.children)
    },
    LazyGlobalMap: () => React.createElement('div', { 'data-testid': 'lazy-global-map' })
  }
})
jest.mock('react-map-gl', () => jest.requireActual('../../../tests/mapsMocks').createMapMock())
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSearchParams: () => mockSearchParams
}))
jest.mock('../../../js/hooks/useUrlParams', () => ({
  useUrlParams: () => ({
    fromUrl: mockFromUrl,
    toUrl: mockToUrl
  })
}))
jest.mock('next-auth/react', () => ({
  SessionProvider: ({ children }: any) => <div data-testid='session-provider'>{children}</div>
}))
jest.mock('../../../components/AuthenticatedProfileNavButton', () => ({
  __esModule: true,
  default: ({ isMobile }: any) => <div data-testid='profile-nav-button'>mobile:{String(isMobile)}</div>
}))

const camera = { zoom: 8, center: { lat: 37.8, lng: -119.5 } }

describe('maps app routes and shell components', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetMapMockState()
    mockGlobalMapProps = undefined
    mockSearchParams = new URLSearchParams()
    mockFromUrl.mockReturnValue({ camera, areaId: 'area-1' })
    mockToUrl.mockReturnValue('/maps?areaId=area-1')
  })

  it('initializes from camera and area URL parameters and forwards camera movement', () => {
    render(<FullScreenMap />)

    expect(mockGlobalMapProps.showFullscreenControl).toBe(false)
    expect(mockGlobalMapProps.initialAreaId).toBe('area-1')
    expect(mockGlobalMapProps.initialCenter).toEqual([-119.5, 37.8])
    expect(mockGlobalMapProps.initialZoom).toBe(8)
    expect(mockGlobalMapProps.initialViewState).toBeUndefined()

    mockFromUrl.mockReturnValue({ camera, areaId: 'area-2' })
    mockToUrl.mockReturnValue('/maps?camera=9/38.00000/-120.00000&areaId=area-2')
    act(() => {
      mockGlobalMapProps.onCameraMovement({ zoom: 9, center: { lat: 38, lng: -120 } })
    })
    expect(mockToUrl).toHaveBeenCalledWith({
      camera: { zoom: 9, center: { lat: 38, lng: -120 } },
      areaId: 'area-2'
    })
    expect(mockReplace).toHaveBeenCalledWith(
      '/maps?camera=9/38.00000/-120.00000&areaId=area-2',
      { scroll: false }
    )
  })

  it('handles map clicks with and without area ids', () => {
    mockFromUrl.mockReturnValue({ camera, areaId: 'area-1' })
    mockToUrl.mockReturnValueOnce('/maps?areaId=crag-9').mockReturnValueOnce('/maps?areaId=null')
    render(<FullScreenMap />)

    act(() => {
      mockGlobalMapProps.handleOnClick({
        features: [{ properties: { id: 'crag-9' } }]
      })
    })
    expect(mockToUrl).toHaveBeenCalledWith({ camera, areaId: 'crag-9' })
    expect(mockReplace).toHaveBeenCalledWith('/maps?areaId=crag-9', { scroll: false })

    mockFromUrl.mockReturnValue({ camera, areaId: null })
    act(() => {
      mockGlobalMapProps.handleOnClick({ features: [] })
    })
    expect(mockToUrl).toHaveBeenLastCalledWith({ camera, areaId: null })
    expect(mockReplace).toHaveBeenLastCalledWith('/maps?areaId=null', { scroll: false })
  })

  it('defaults to zoom 2 when URL has no camera parameters', () => {
    mockFromUrl.mockReturnValue({ camera: null, areaId: null })
    render(<FullScreenMap />)
    expect(mockGlobalMapProps.initialCenter).toBeUndefined()
    expect(mockGlobalMapProps.initialZoom).toBe(2)
    expect(mockGlobalMapProps.initialAreaId).toBeUndefined()
  })

  it('parses polygon and bbox search parameters into boundary and view state', () => {
    const polygon = [[0, 0], [1, 0], [1, 1], [0, 0]]
    mockSearchParams = new URLSearchParams(
      `polygon=${encodeURIComponent(JSON.stringify(polygon))}&bbox=-120,37,-119,38`
    )
    render(<FullScreenMap />)

    expect(mockGlobalMapProps.initialViewState).toEqual({
      bounds: [-120, 37, -119, 38],
      fitBoundsOptions: {
        padding: { top: 45, left: 45, bottom: 45, right: 45 },
        duration: 0,
        maxZoom: 12
      }
    })
    const source = mapMockState.sources.find(item => item.id === 'child-areas-polygon')
    expect(source).toBeDefined()
    expect(source?.data.properties.name).toBe('Imported Polygon')
    expect(mapMockState.layers.find(layer => layer.id === 'polygon')).toBeDefined()
  })

  it('fits a selected area only when camera and bbox are absent', () => {
    mockFromUrl.mockReturnValue({ camera: null, areaId: 'remote-area' })
    const { rerender } = render(<FullScreenMap />)
    expect(mockGlobalMapProps.fitSelectedArea).toBe(true)
    mockSearchParams = new URLSearchParams('bbox=120,-35,121,-34')
    rerender(<FullScreenMap />)
    expect(mockGlobalMapProps.fitSelectedArea).toBe(false)
    mockSearchParams = new URLSearchParams()
    mockFromUrl.mockReturnValue({ camera, areaId: 'remote-area' })
    rerender(<FullScreenMap />)
    expect(mockGlobalMapProps.fitSelectedArea).toBe(false)
  })

  it('ignores empty polygon and bbox parameters', () => {
    mockSearchParams = new URLSearchParams('polygon=&bbox=')
    render(<FullScreenMap />)
    expect(mockGlobalMapProps.initialViewState).toBeUndefined()
    expect(mapMockState.sources).toHaveLength(0)
  })

  it('renders ProfileMenu with home link and authenticated button', () => {
    render(<ProfileMenu />)
    expect(screen.getByTestId('session-provider')).toBeInTheDocument()
    const home = screen.getByRole('link', { name: /home/i })
    expect(home).toHaveAttribute('href', '/')
    expect(screen.getByTestId('profile-nav-button')).toHaveTextContent('mobile:false')
  })

  it('renders the maps page inside the page shell', async () => {
    expect(pageDynamic).toBe('force-dynamic')
    const element = await MapPage()
    render(element)
    expect(screen.getByTestId('session-provider')).toBeInTheDocument()
    expect(screen.getByTestId('global-map')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /home/i })).toHaveAttribute('href', '/')
  })

  it('loads an area once across camera changes and reloads when the area changes', async () => {
    const area = { uuid: 'remote-area', metadata: { bbox: [120, -35, 121, -34] } }
    const mockedGetArea = getArea as jest.Mock
    mockedGetArea.mockResolvedValueOnce({ area }).mockResolvedValueOnce({ area: null })
    mockFromUrl.mockReturnValue({ camera: null, areaId: 'remote-area' })
    const { rerender } = await act(async () => render(<FullScreenMap />))
    expect(mockedGetArea).toHaveBeenCalledTimes(1)
    expect(mockedGetArea).toHaveBeenCalledWith('remote-area', 'cache-first')
    expect(mockGlobalMapProps.selectedArea).toEqual(area)
    mockFromUrl.mockReturnValue({ camera, areaId: 'remote-area' })
    mockSearchParams = new URLSearchParams('camera=8/37.8/-119.5&areaId=remote-area')
    rerender(<FullScreenMap />)
    expect(mockedGetArea).toHaveBeenCalledTimes(1)
    mockFromUrl.mockReturnValue({ camera, areaId: 'other-area' })
    rerender(<FullScreenMap />)
    await act(async () => {})
    expect(mockedGetArea).toHaveBeenCalledTimes(2)
    expect(mockedGetArea).toHaveBeenLastCalledWith('other-area', 'cache-first')
  })

  it('exports maps layout metadata and renders children', () => {
    expect(mapsMetadata.title).toBe('Open climb maps')
    expect(mapsMetadata.description).toBe('Free rock climbing platform')
    expect(mapsMetadata.openGraph?.images).toBe('/south-africa-og.jpeg')
    expect(mapsMetadata.metadataBase?.toString()).toMatch(/^https?:\/\//)
    render(<MapsRootLayout><div data-testid='layout-child'>child</div></MapsRootLayout>)
    expect(screen.getByTestId('layout-child')).toBeInTheDocument()
  })

  it('handles profile menu buttons via user event setup', async () => {
    const user = userEvent.setup()
    render(<ProfileMenu />)
    await user.click(screen.getByTestId('profile-nav-button'))
    expect(screen.getByTestId('profile-nav-button')).toBeInTheDocument()
  })
})
