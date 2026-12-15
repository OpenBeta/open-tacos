import { act, fireEvent, render, screen } from '@testing-library/react'
import { GlobalMap } from '../GlobalMap'
import { MAP_STYLES } from '../MapSelector'
import { mapMockState, resetMapMockState } from '../../../tests/mapsMocks'

const mockReplace = jest.fn()
const mockUseRouter = jest.fn(() => ({ replace: mockReplace }))
const mockFromUrl = jest.fn()
const mockToUrl = jest.fn()

jest.mock('react-map-gl/maplibre', () => jest.requireActual('../../../tests/mapsMocks').createMapMock())
jest.mock('maplibre-gl', () => ({}))
jest.mock('next/dynamic', () => ({
  __esModule: true,
  default: () => () => <div data-testid='lazy-component' />
}))
jest.mock('next/navigation', () => ({
  useRouter: () => mockUseRouter()
}))
jest.mock('../../../js/hooks/useUrlParams', () => ({
  useUrlParams: () => ({
    fromUrl: mockFromUrl,
    toUrl: mockToUrl
  })
}))
jest.mock('../MapToolbar', () => ({
  MapToolbar: ({ layerState, onChange }: any) => (
    <div data-testid='map-toolbar'>
      <span data-testid='layer-state'>{JSON.stringify(layerState)}</span>
      <button type='button' onClick={() => onChange({ ...layerState, crags: layerState.crags !== true })}>Toggle Layers</button>
    </div>
  )
}))
jest.mock('../MapLayersSelector', () => ({
  __esModule: true,
  default: ({ emit }: any) => <button type='button' onClick={() => emit('dark')}>Select Dark Style</button>
}))
jest.mock('../OBCustomLayers', () => ({
  OBCustomLayers: ({ layersState, mapType }: any) => (
    <div
      data-testid='custom-layers'
      data-map-type={mapType}
      data-layers={JSON.stringify(layersState)}
    />
  )
}))
jest.mock('../AreaActiveMarker', () => ({
  SelectedFeature: ({ feature }: any) => <div data-testid='selected-feature'>{feature.type}</div>
}))
jest.mock('../TileHandlers/Drawer', () => ({
  Drawer: ({ feature }: any) => feature == null ? null : <div data-testid='drawer'>{feature.type}</div>
}))
jest.mock('../TileHandlers/HoverCard', () => ({
  HoverCard: (props: any) => (
    <button type='button' data-testid='hover-card' onClick={() => props.onClick(props)}>
      {props.type}
    </button>
  )
}))

function makeCragFeature (id = 'crag-1'): any {
  return {
    layer: { id: 'crag-markers' },
    geometry: { type: 'Point', coordinates: [-119.5, 37.8] },
    properties: {
      id,
      name: 'Half Dome',
      ancestors: JSON.stringify(['USA']),
      pathTokens: JSON.stringify(['USA', 'California']),
      content: JSON.stringify({ description: 'Big wall' }),
      climbs: JSON.stringify([{ id: 'climb-1', name: 'NW Face', type: { trad: true } }]),
      media: JSON.stringify([]),
      totalClimbs: 1
    }
  }
}

function makeAreaFeature (id = 'area-1'): any {
  return {
    layer: { id: 'area-boundaries' },
    geometry: { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] },
    properties: {
      id,
      areaName: 'Yosemite',
      pathTokens: JSON.stringify(['USA']),
      ancestors: JSON.stringify(['USA']),
      media: JSON.stringify([]),
      children: JSON.stringify([]),
      content: JSON.stringify({ description: 'Park' }),
      totalClimbs: 10,
      aggregate: JSON.stringify({})
    }
  }
}

function makeMapInstance (): any {
  return {
    jumpTo: jest.fn(),
    fitBounds: jest.fn(),
    setFeatureState: jest.fn(),
    on: jest.fn(),
    querySourceFeatures: jest.fn(() => [])
  }
}

describe('GlobalMap', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetMapMockState()
    window.history.replaceState({}, '', '/maps')
    mockFromUrl.mockReturnValue({ camera: null, areaId: null })
    mockToUrl.mockReturnValue('/maps?areaId=crag-1')
  })

  it('renders map defaults, controls, data layers and children', () => {
    render(
      <GlobalMap>
        <div data-testid='child-content'>child</div>
      </GlobalMap>
    )

    expect(screen.getByTestId('global-map')).toBeInTheDocument()
    expect(mapMockState.mapProps).toMatchObject({
      id: 'global-map',
      mapStyle: MAP_STYLES.light.style,
      cursor: 'default',
      cooperativeGestures: true,
      interactiveLayerIds: ['crag-markers', 'crag-name-labels', 'area-boundaries', 'organizations']
    })
    expect(screen.getByTestId('child-content')).toBeInTheDocument()
    expect(screen.getByTestId('map-toolbar')).toBeInTheDocument()
    expect(screen.getByTestId('map-toolbar')).toHaveTextContent('"crags":true')
    expect(screen.getByTestId('custom-layers')).toHaveAttribute('data-map-type', 'light')
    expect(screen.getByTestId('custom-layers')).toHaveAttribute(
      'data-layers',
      JSON.stringify({ areaBoundaries: false, organizations: false, heatmap: false, crags: true })
    )
    expect(screen.getByTestId('control-fullscreen')).toBeInTheDocument()
    expect(screen.getAllByTestId('control-scale')).toHaveLength(2)
    expect(screen.getByTestId('control-navigation')).toBeInTheDocument()
    expect(screen.getByTestId('control-geolocate')).toBeInTheDocument()
    expect(screen.queryByTestId('selected-feature')).not.toBeInTheDocument()
    expect(screen.queryByTestId('drawer')).not.toBeInTheDocument()
    expect(screen.queryByTestId('hover-card')).not.toBeInTheDocument()
  })

  it('can hide fullscreen control and updates toolbar layer state', () => {
    const { rerender } = render(<GlobalMap showFullscreenControl={false} />)
    expect(screen.queryByTestId('control-fullscreen')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Toggle Layers' }))
    expect(screen.getByTestId('layer-state')).toHaveTextContent('"crags":false')
    expect(screen.getByTestId('custom-layers')).toHaveAttribute(
      'data-layers',
      JSON.stringify({ areaBoundaries: false, organizations: false, heatmap: false, crags: false })
    )

    rerender(<GlobalMap showFullscreenControl />)
    expect(screen.getByTestId('control-fullscreen')).toBeInTheDocument()
  })

  it('changes map style and map type when layers selector emits', () => {
    render(<GlobalMap />)
    fireEvent.click(screen.getByRole('button', { name: 'Select Dark Style' }))
    expect(mapMockState.mapProps.mapStyle).toEqual(MAP_STYLES.dark.style)
    expect(screen.getByTestId('custom-layers')).toHaveAttribute('data-map-type', 'dark')
  })

  it('jumps to initial center/zoom on load', () => {
    render(<GlobalMap initialCenter={[-119.5, 37.8]} initialZoom={9} />)
    const mapInstance = makeMapInstance()

    act(() => {
      mapMockState.mapProps.onLoad({ target: mapInstance })
    })
    expect(mapInstance.jumpTo).toHaveBeenCalledWith({ center: [-119.5, 37.8], zoom: 9 })
    expect(mapInstance.fitBounds).not.toHaveBeenCalled()
  })

  it('does not jump on load when initial zoom is missing', () => {
    render(<GlobalMap initialCenter={[-119.5, 37.8]} />)
    const mapInstance = makeMapInstance()
    act(() => {
      mapMockState.mapProps.onLoad({ target: mapInstance })
    })
    expect(mapInstance.jumpTo).not.toHaveBeenCalled()
    expect(mapInstance.fitBounds).not.toHaveBeenCalled()
  })

  it('fits initial view state bounds on load and ignores null targets', () => {
    const bounds = [-120, 37, -119, 38] as any
    const fitBoundsOptions = { padding: 20 }
    render(<GlobalMap initialViewState={{ bounds, fitBoundsOptions }} />)
    act(() => {
      mapMockState.mapProps.onLoad({ target: null })
    })

    const mapInstance = makeMapInstance()
    act(() => {
      mapMockState.mapProps.onLoad({ target: mapInstance })
    })
    expect(mapInstance.fitBounds).toHaveBeenCalledWith(bounds, fitBoundsOptions)
    expect(mapInstance.jumpTo).not.toHaveBeenCalled()
  })

  it('reports camera movement on move end after load', () => {
    const onCameraMovement = jest.fn()
    render(<GlobalMap onCameraMovement={onCameraMovement} />)
    const mapInstance = makeMapInstance()

    act(() => {
      mapMockState.mapProps.onMoveEnd({ viewState: { latitude: 37.8, longitude: -119.5, zoom: 7 } })
    })
    expect(onCameraMovement).not.toHaveBeenCalled()

    act(() => {
      mapMockState.mapProps.onLoad({ target: mapInstance })
    })
    act(() => {
      mapMockState.mapProps.onMoveEnd({ viewState: { latitude: 37.8, longitude: -119.5, zoom: 7 } })
    })
    expect(onCameraMovement).toHaveBeenCalledWith({
      center: { lat: 37.8, lng: -119.5 },
      zoom: 7
    })
  })

  it('updates cursor on drag start and drag end', () => {
    render(<GlobalMap />)
    act(() => {
      mapMockState.mapProps.onDragStart()
    })
    expect(mapMockState.mapProps.cursor).toBe('move')

    act(() => {
      mapMockState.mapProps.onDragEnd()
    })
    expect(mapMockState.mapProps.cursor).toBe('default')
  })

  it('selects and clears features on map click', () => {
    const handleOnClick = jest.fn()
    render(<GlobalMap handleOnClick={handleOnClick} />)
    const mapInstance = makeMapInstance()
    act(() => {
      mapMockState.mapProps.onLoad({ target: mapInstance })
    })

    act(() => {
      mapMockState.mapProps.onClick({ features: [], point: { x: 0, y: 0 } })
    })
    expect(handleOnClick).toHaveBeenCalled()
    expect(screen.queryByTestId('selected-feature')).not.toBeInTheDocument()
    expect(screen.queryByTestId('drawer')).not.toBeInTheDocument()

    const feature = makeCragFeature('crag-1')
    act(() => {
      mapMockState.mapProps.onClick({ features: [feature], point: { x: 5, y: 6 } })
    })
    expect(screen.getByTestId('selected-feature')).toHaveTextContent('crag-markers')
    expect(screen.getByTestId('drawer')).toHaveTextContent('crag-markers')
    expect(mapInstance.setFeatureState).toHaveBeenCalledWith(
      { source: 'areas', sourceLayer: 'areas', id: 'crag-1' },
      { selected: true, hover: false }
    )

    mapInstance.setFeatureState.mockClear()
    const secondFeature = makeCragFeature('crag-2')
    act(() => {
      mapMockState.mapProps.onClick({ features: [secondFeature], point: { x: 7, y: 8 } })
    })
    expect(mapInstance.setFeatureState).toHaveBeenCalledWith(
      { source: 'areas', sourceLayer: 'areas', id: 'crag-1' },
      { selected: false, hover: false }
    )
    expect(mapInstance.setFeatureState).toHaveBeenCalledWith(
      { source: 'areas', sourceLayer: 'areas', id: 'crag-2' },
      { selected: true, hover: false }
    )
    expect(screen.getByTestId('selected-feature')).toHaveTextContent('crag-markers')

    mapInstance.setFeatureState.mockClear()
    act(() => {
      mapMockState.mapProps.onClick({ features: [], point: { x: 0, y: 0 } })
    })
    expect(screen.queryByTestId('selected-feature')).not.toBeInTheDocument()
  })

  it('handles area boundary feature clicks', () => {
    render(<GlobalMap />)
    const mapInstance = makeMapInstance()
    act(() => {
      mapMockState.mapProps.onLoad({ target: mapInstance })
    })

    act(() => {
      mapMockState.mapProps.onClick({
        features: [makeAreaFeature('area-9')],
        point: { x: 2, y: 3 }
      })
    })
    expect(screen.getByTestId('selected-feature')).toHaveTextContent('area-boundaries')
    expect(screen.getByTestId('drawer')).toHaveTextContent('area-boundaries')
  })

  it('shows hover card on recognized hover and clears it on mouse leave', () => {
    render(<GlobalMap />)
    const mapInstance = makeMapInstance()
    act(() => {
      mapMockState.mapProps.onLoad({ target: mapInstance })
    })

    act(() => {
      mapMockState.mapProps.onMouseEnter({
        point: { x: 1, y: 2 },
        features: [
          { layer: { id: 'organizations' }, geometry: { type: 'Point', coordinates: [0, 0] }, properties: {} },
          makeCragFeature('crag-3')
        ]
      })
    })
    expect(mapMockState.mapProps.cursor).toBe('pointer')
    expect(screen.getByTestId('hover-card')).toHaveTextContent('crag-markers')
    expect(mapInstance.setFeatureState).toHaveBeenCalledWith(
      { source: 'areas', sourceLayer: 'areas', id: 'crag-3' },
      { hover: true }
    )

    mapInstance.setFeatureState.mockClear()
    act(() => {
      mapMockState.mapProps.onMouseLeave()
    })
    expect(mapMockState.mapProps.cursor).toBe('default')
    expect(screen.queryByTestId('hover-card')).not.toBeInTheDocument()
    expect(mapInstance.setFeatureState).toHaveBeenCalledWith(
      { source: 'areas', sourceLayer: 'areas', id: 'crag-3' },
      { hover: false }
    )

    mapInstance.setFeatureState.mockClear()
    act(() => {
      mapMockState.mapProps.onMouseEnter({
        point: { x: 1, y: 2 },
        features: [{ layer: { id: 'organizations' }, geometry: { type: 'Point', coordinates: [0, 0] }, properties: {} }]
      })
    })
    expect(mapMockState.mapProps.cursor).toBe('default')
    expect(mapInstance.setFeatureState).not.toHaveBeenCalled()

    act(() => {
      mapMockState.mapProps.onMouseLeave()
    })
    expect(mapInstance.setFeatureState).not.toHaveBeenCalled()
  })

  it('handles hover events with no feature or null map instance', () => {
    render(<GlobalMap />)
    act(() => {
      mapMockState.mapProps.onMouseEnter({ point: { x: 0, y: 0 }, features: undefined })
    })
    expect(screen.queryByTestId('hover-card')).not.toBeInTheDocument()
  })

  it('selects the hovered feature URL and updates selected feature state on click', () => {
    mockFromUrl.mockReturnValue({ camera: { zoom: 8, center: { lat: 37.8, lng: -119.5 } }, areaId: null })
    mockToUrl.mockReturnValue('/maps?camera=8/37.80000/-119.50000&areaId=area-1')
    render(<GlobalMap />)
    const mapInstance = makeMapInstance()
    act(() => {
      mapMockState.mapProps.onLoad({ target: mapInstance })
    })

    act(() => {
      mapMockState.mapProps.onMouseEnter({
        point: { x: 3, y: 4 },
        features: [makeAreaFeature('area-1')]
      })
    })
    expect(screen.getByTestId('hover-card')).toHaveTextContent('area-boundaries')

    mapInstance.setFeatureState.mockClear()
    fireEvent.click(screen.getByTestId('hover-card'))

    expect(mockToUrl).toHaveBeenCalledWith({
      camera: { zoom: 8, center: { lat: 37.8, lng: -119.5 } },
      areaId: 'area-1'
    })
    expect(mockReplace).toHaveBeenCalledWith('/maps?camera=8/37.80000/-119.50000&areaId=area-1', { scroll: false })
    expect(screen.queryByTestId('hover-card')).not.toBeInTheDocument()
    expect(mapInstance.setFeatureState).toHaveBeenCalledWith(
      { source: 'areas', sourceLayer: 'areas', id: 'area-1' },
      { selected: true, hover: false }
    )
    expect(screen.getByTestId('selected-feature')).toHaveTextContent('area-boundaries')
  })

  it('ignores hover card clicks for features without an area id', () => {
    render(<GlobalMap />)
    const mapInstance = makeMapInstance()
    act(() => {
      mapMockState.mapProps.onLoad({ target: mapInstance })
    })
    act(() => {
      mapMockState.mapProps.onMouseEnter({
        point: { x: 3, y: 4 },
        features: [makeCragFeature('')]
      })
    })
    fireEvent.click(screen.getByTestId('hover-card'))
    expect(mockReplace).not.toHaveBeenCalled()
    expect(screen.getByTestId('hover-card')).toBeInTheDocument()
  })

  it('loads source data and selects initial area when found', () => {
    render(<GlobalMap initialAreaId='area-5' />)
    const mapInstance = makeMapInstance()
    mapInstance.querySourceFeatures.mockReturnValue([makeCragFeature('area-5')])
    act(() => {
      mapMockState.mapProps.onLoad({ target: mapInstance })
    })

    expect(mapInstance.on).toHaveBeenCalledWith('sourcedata', expect.any(Function))
    const onSourceData = mapInstance.on.mock.calls[0][1]

    act(() => {
      onSourceData({ sourceId: 'other', isSourceLoaded: true })
    })
    expect(mapInstance.querySourceFeatures).not.toHaveBeenCalled()

    act(() => {
      onSourceData({ sourceId: 'crags', isSourceLoaded: false })
    })
    expect(mapInstance.querySourceFeatures).not.toHaveBeenCalled()

    act(() => {
      onSourceData({ sourceId: 'crags', isSourceLoaded: true })
    })

    expect(mapInstance.querySourceFeatures).toHaveBeenCalledWith('crags', {
      sourceLayer: 'crags',
      filter: ['==', ['get', 'id'], 'area-5']
    })
    expect(screen.getByTestId('selected-feature')).toHaveTextContent('crag-name-labels')
    expect(mapInstance.setFeatureState).toHaveBeenCalledWith(
      { source: 'areas', sourceLayer: 'areas', id: 'area-5' },
      { selected: true, hover: false }
    )
  })

  it('does not select initial area when query returns no feature', () => {
    render(<GlobalMap initialAreaId='missing-area' />)
    const mapInstance = makeMapInstance()
    act(() => {
      mapMockState.mapProps.onLoad({ target: mapInstance })
    })
    const onSourceData = mapInstance.on.mock.calls[0][1]
    act(() => {
      onSourceData({ sourceId: 'crags', isSourceLoaded: true })
    })
    expect(mapInstance.querySourceFeatures).toHaveBeenCalled()
    expect(screen.queryByTestId('selected-feature')).not.toBeInTheDocument()
  })
})
