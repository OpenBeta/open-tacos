import { act, render } from '@testing-library/react'
import { GlobalMap } from '../GlobalMap'

const mapState: { props: any } = { props: {} }

jest.mock('react-map-gl/maplibre', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const Map = React.forwardRef((props: any, ref: any): any => {
    mapState.props = props
    return React.createElement('div', { 'data-testid': 'map' }, props.children)
  })
  const Null = (): null => null
  return {
    __esModule: true,
    default: Map,
    Map,
    FullscreenControl: Null,
    ScaleControl: Null,
    NavigationControl: Null,
    GeolocateControl: Null,
    Marker: Null,
    Source: Null,
    Layer: Null
  }
})
jest.mock('maplibre-gl', () => ({}))
jest.mock('next/dynamic', () => ({
  __esModule: true,
  default: () => () => null
}))
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn() })
}))
jest.mock('../../../js/hooks/useUrlParams', () => ({
  useUrlParams: () => ({
    fromUrl: jest.fn(() => ({ camera: null, areaId: null })),
    toUrl: jest.fn()
  })
}))
jest.mock('../MapToolbar', () => ({ MapToolbar: () => null }))
jest.mock('../MapLayersSelector', () => ({
  __esModule: true,
  default: () => null
}))
jest.mock('../OBCustomLayers', () => ({ OBCustomLayers: () => null }))
jest.mock('../AreaActiveMarker', () => ({ SelectedFeature: () => null }))
jest.mock('../TileHandlers/Drawer', () => ({ Drawer: () => null }))
jest.mock('../TileHandlers/HoverCard', () => ({ HoverCard: () => null }))

describe('GlobalMap empty click feature-state regression (#1518)', () => {
  it('clears the previously selected feature state when clicking empty map', () => {
    render(<GlobalMap />)
    const mapInstance = {
      jumpTo: jest.fn(),
      fitBounds: jest.fn(),
      setFeatureState: jest.fn(),
      on: jest.fn(),
      querySourceFeatures: jest.fn(() => [])
    }
    act(() => {
      mapState.props.onLoad({ target: mapInstance })
    })
    const feature = {
      layer: { id: 'crag-markers' },
      geometry: { type: 'Point', coordinates: [-119.5, 37.8] },
      properties: {
        id: 'crag-1',
        name: 'Half Dome',
        ancestors: '["USA"]',
        pathTokens: '["USA"]',
        content: '{}',
        climbs: '[]',
        media: '[]',
        totalClimbs: 1
      }
    }
    act(() => {
      mapState.props.onClick({ features: [feature], point: { x: 1, y: 2 } })
    })
    expect(mapInstance.setFeatureState).toHaveBeenCalledWith(
      { source: 'areas', sourceLayer: 'areas', id: 'crag-1' },
      { selected: true, hover: false }
    )

    mapInstance.setFeatureState.mockClear()
    act(() => {
      mapState.props.onClick({ features: [], point: { x: 0, y: 0 } })
    })
    expect(mapInstance.setFeatureState).toHaveBeenCalledWith(
      { source: 'areas', sourceLayer: 'areas', id: 'crag-1' },
      { selected: false, hover: false }
    )
  })
})
