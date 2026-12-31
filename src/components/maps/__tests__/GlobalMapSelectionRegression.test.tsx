import { act, render, screen } from '@testing-library/react'
import { GlobalMap } from '../GlobalMap'

const mapState: { props: any, feature?: any } = { props: {} }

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
jest.mock('../TileHandlers/Drawer', () => ({
  Drawer: ({ feature }: any) => {
    mapState.feature = feature
    return feature == null ? null : <div data-testid='selected-area'>{feature.data.id}</div>
  }
}))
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

describe('shared area map links', () => {
  it('fits and selects an area outside loaded tiles using its metadata', () => {
    const area = {
      uuid: 'remote-area',
      id: 'remote-area',
      areaName: 'Remote area',
      metadata: { bbox: [120, -35, 121, -34], lng: 120.5, lat: -34.5, leaf: false, polygon: null },
      ancestors: [],
      pathTokens: [],
      content: {},
      media: [],
      totalClimbs: 2,
      aggregate: {},
      children: [{ uuid: 'child-uuid', areaName: 'Child area', totalClimbs: 2, aggregate: { byGrade: [] } }]
    }
    const map = { jumpTo: jest.fn(), fitBounds: jest.fn(), setFeatureState: jest.fn(), on: jest.fn(), querySourceFeatures: jest.fn(() => []) }
    render(<GlobalMap initialAreaId='remote-area' selectedArea={area as any} fitSelectedArea />)
    act(() => { mapState.props.onLoad({ target: map }) })
    expect(map.fitBounds).toHaveBeenCalledWith(area.metadata.bbox, { padding: 45, duration: 0, maxZoom: 12 })
    expect(screen.getByTestId('selected-area')).toHaveTextContent('remote-area')
    expect(map.querySourceFeatures).not.toHaveBeenCalled()
    expect(mapState.feature.data.subareas).toEqual([
      { id: 'child-uuid', uuid: 'child-uuid', areaName: 'Child area', totalClimbs: 2, aggregate: { byGrade: [] } }
    ])
  })

  it('preserves an explicitly supplied camera while selecting the area', () => {
    const area = {
      uuid: 'remote-area',
      areaName: 'Remote crag',
      metadata: { bbox: [120, -35, 121, -34], lng: 120.5, lat: -34.5, leaf: true },
      ancestors: [],
      pathTokens: [],
      content: {},
      media: [],
      totalClimbs: 1,
      aggregate: {},
      climbs: []
    }
    const map = { jumpTo: jest.fn(), fitBounds: jest.fn(), setFeatureState: jest.fn(), on: jest.fn(), querySourceFeatures: jest.fn(() => []) }
    render(<GlobalMap initialAreaId='remote-area' selectedArea={area as any} fitSelectedArea={false} />)
    act(() => { mapState.props.onLoad({ target: map }) })
    expect(map.fitBounds).not.toHaveBeenCalled()
    expect(screen.getByTestId('selected-area')).toHaveTextContent('remote-area')
  })
  it('falls back to the tile lookup when area metadata is invalid', () => {
    const map = { jumpTo: jest.fn(), fitBounds: jest.fn(), setFeatureState: jest.fn(), on: jest.fn(), querySourceFeatures: jest.fn(() => []) }
    render(<GlobalMap initialAreaId='remote-area' selectedArea={{ uuid: 'remote-area', metadata: { bbox: [] } } as any} fitSelectedArea />)
    act(() => { mapState.props.onLoad({ target: map }) })
    const sourceLoaded = map.on.mock.calls[0] as unknown as [string, (event: any) => void]
    act(() => { sourceLoaded[1]({ sourceId: 'crags', isSourceLoaded: true }) })
    expect(map.fitBounds).not.toHaveBeenCalled()
    expect(map.querySourceFeatures).toHaveBeenCalled()
    expect(screen.queryByTestId('selected-area')).toBeNull()
  })
})
