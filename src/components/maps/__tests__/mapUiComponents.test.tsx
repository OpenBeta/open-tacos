import { fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import AreaMap from '../AreaMap'
import { SelectedFeature } from '../AreaActiveMarker'
import { CardGallery, MiniCarousel } from '../CardGallery'
import MapLayersSelector from '../MapLayersSelector'
import { MAP_STYLES } from '../MapSelector'
import { MapToolbar } from '../MapToolbar'
import { OBCustomLayers } from '../OBCustomLayers'
import { mapMockState, resetMapMockState } from '../../../tests/mapsMocks'

let mockGlobalMapProps: any

jest.mock('react-map-gl/maplibre', () => jest.requireActual('../../../tests/mapsMocks').createMapMock())
jest.mock('react-map-gl', () => jest.requireActual('../../../tests/mapsMocks').createMapMock())
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ alt, src, ...rest }: any) => <img alt={alt} src={typeof src === 'string' ? src : src?.src} {...rest} />
}))

jest.mock('../GlobalMap', () => {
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

let mockEmblaApi: any

jest.mock('embla-carousel-react', () => ({
  __esModule: true,
  default: jest.fn(() => [jest.fn(), mockEmblaApi])
}))

const defaultLayers = {
  areaBoundaries: true,
  organizations: false,
  heatmap: false,
  crags: true
}

describe('map ui components', () => {
  beforeEach(() => {
    resetMapMockState()
    mockGlobalMapProps = undefined
    mockEmblaApi = {
      canScrollPrev: jest.fn(() => true),
      canScrollNext: jest.fn(() => false),
      scrollPrev: jest.fn(),
      scrollNext: jest.fn(),
      on: jest.fn()
    }
  })

  it('exposes the four configured map styles', () => {
    expect(Object.keys(MAP_STYLES)).toEqual(['outdoor', 'light', 'dark', 'satellite'])
    expect(MAP_STYLES.light.style).toBe('https://tiles.openfreemap.org/styles/positron')
    expect(MAP_STYLES.dark.imgUrl).toBe('/images/map-thumbnails/dark.webp')
    expect(MAP_STYLES.satellite.style).toMatchObject({
      version: 8,
      layers: [{ id: 'satellite', type: 'raster', source: 'satellite' }]
    })
  })

  it('toggles data layers in MapToolbar', () => {
    const onChange = jest.fn()
    render(<MapToolbar layerState={defaultLayers} onChange={onChange} />)

    const crags = screen.getByRole('checkbox', { name: 'Crags/Boulders' })
    const boundaries = screen.getByRole('checkbox', { name: 'Boundaries' })
    expect(crags).toBeChecked()
    expect(boundaries).toBeChecked()

    fireEvent.click(crags)
    expect(onChange).toHaveBeenCalledWith({ ...defaultLayers, crags: false })

    fireEvent.click(boundaries)
    expect(onChange).toHaveBeenCalledWith({ ...defaultLayers, areaBoundaries: false })
  })

  it('displays localized map styles and emits the original style key', async () => {
    const user = userEvent.setup()
    const emit = jest.fn()
    render(<MapLayersSelector emit={emit} />, 'es')
    await user.click(screen.getByRole('button', { name: 'Estilo de mapa actual' }))
    await user.click(await screen.findByText('oscuro'))
    expect(emit).toHaveBeenCalledWith('dark')
  })

  it('selects a map style from MapLayersSelector', async () => {
    const user = userEvent.setup()
    const emit = jest.fn()
    render(<MapLayersSelector emit={emit} />)

    const trigger = screen.getByRole('button', { name: /currently selected map style/i })
    const initialImage = trigger.querySelector('img')
    expect(initialImage).toHaveAttribute('src', MAP_STYLES.light.imgUrl)

    await user.click(trigger)
    expect(await screen.findByText('dark')).toBeInTheDocument()

    await user.click(screen.getByText('dark'))
    expect(emit).toHaveBeenCalledWith('dark')
    await waitFor(() => {
      expect(screen.getByAltText('Currently selected map style')).toHaveAttribute('src', MAP_STYLES.dark.imgUrl)
    })
  })

  it('renders custom layers with visibility and style based on state and map type', () => {
    const { rerender } = render(<OBCustomLayers layersState={defaultLayers} mapType='light' />)

    const areaBoundaryLayer = mapMockState.layers.find(layer => layer.id === 'area-boundaries')
    const areaBackgroundLayer = mapMockState.layers.find(layer => layer.id === 'area-background')
    const cragMarkerLayer = mapMockState.layers.find(layer => layer.id === 'crag-markers')
    const cragLabelLayer = mapMockState.layers.find(layer => layer.id === 'crag-name-labels')

    expect(areaBoundaryLayer?.layout.visibility).toBe('visible')
    expect(areaBackgroundLayer?.layout.visibility).toBe('visible')
    expect(cragMarkerLayer?.layout.visibility).toBe('visible')
    expect(cragLabelLayer?.layout.visibility).toBe('visible')
    expect(cragLabelLayer?.paint['text-halo-color']).toBe('#ffffff')
    expect(cragLabelLayer?.paint['text-color'][3]).toBe('#1e40af')
    expect(cragLabelLayer?.paint['text-color'][4]).toBe('#be123c')
    expect(areaBoundaryLayer?.paint['line-color'][2]).toBe('#ec407a')
    expect(areaBoundaryLayer?.paint['line-color'][3]).toBe('#004F6E')
    expect(mapMockState.sources.map(s => s.id)).toEqual(['areas', 'crags'])

    mapMockState.layers = []
    rerender(<OBCustomLayers layersState={{ ...defaultLayers, areaBoundaries: false, crags: false }} mapType='satellite' />)
    expect(mapMockState.layers.find(layer => layer.id === 'area-boundaries')?.layout.visibility).toBe('none')
    expect(mapMockState.layers.find(layer => layer.id === 'crag-name-labels')?.layout.visibility).toBe('none')
    expect(mapMockState.layers.find(layer => layer.id === 'crag-name-labels')?.paint['text-color']).toBe('#ffffff')
    expect(mapMockState.layers.find(layer => layer.id === 'crag-name-labels')?.paint['text-halo-color']).toBe('#1a1a1a')

    mapMockState.layers = []
    rerender(<OBCustomLayers layersState={defaultLayers} mapType='outdoor' />)
    expect(mapMockState.layers.find(layer => layer.id === 'crag-name-labels')?.paint['text-color'][3]).toBe('#0c4a6e')
  })

  it('filters an excluded area out of crag layers only when requested', () => {
    const { rerender } = render(<OBCustomLayers layersState={defaultLayers} mapType='light' />)
    for (const layer of mapMockState.layers) {
      expect(layer).not.toHaveProperty('filter')
    }

    mapMockState.layers = []
    rerender(<OBCustomLayers layersState={defaultLayers} mapType='light' excludeAreaId='area-1' />)
    const byId = (id: string): Record<string, any> | undefined => mapMockState.layers.find(layer => layer.id === id)
    expect(byId('crag-markers')?.filter).toEqual(['!=', ['get', 'id'], 'area-1'])
    expect(byId('crag-name-labels')?.filter).toEqual(['!=', ['get', 'id'], 'area-1'])
    expect(byId('area-boundaries')).not.toHaveProperty('filter')
    expect(byId('area-background')).not.toHaveProperty('filter')

    mapMockState.layers = []
    rerender(<OBCustomLayers layersState={defaultLayers} mapType='light' excludeAreaId='' />)
    expect(byId('crag-markers')).not.toHaveProperty('filter')
  })

  it('renders SelectedFeature only for crag features', () => {
    const base = {
      point: { x: 0, y: 0 },
      data: {},
      mapInstance: {}
    } as any
    const { rerender, container } = render(
      <SelectedFeature feature={{ ...base, type: 'crag-markers', geometry: { type: 'Point', coordinates: [-119.5, 37.8] } }} />
    )
    expect(screen.getByTestId('mock-marker')).toHaveAttribute('data-longitude', '-119.5')
    expect(screen.getByTestId('mock-marker')).toHaveAttribute('data-latitude', '37.8')
    expect(container.querySelector('svg')).toBeInTheDocument()

    mapMockState.markers = []
    rerender(
      <SelectedFeature feature={{ ...base, type: 'crag-name-labels', geometry: { type: 'Point', coordinates: [1, 2] } }} />
    )
    expect(screen.getByTestId('mock-marker')).toHaveAttribute('data-longitude', '1')

    rerender(
      <SelectedFeature feature={{ ...base, type: 'area-boundaries', geometry: { type: 'Point', coordinates: [1, 2] } }} />
    )
    expect(screen.queryByTestId('mock-marker')).not.toBeInTheDocument()
  })

  it('renders AreaMap boundary polygon and bounds both with and without subareas', () => {
    const area = {
      areaName: 'Yosemite',
      metadata: {
        bbox: [-120, 37, -119, 38],
        polygon: [[-120, 37], [-119, 38], [-119, 37]]
      }
    } as any
    const { container, rerender } = render(
      <AreaMap area={area} subAreas={[{ uuid: 'child-1' } as any]} focused={null} selected={null} />
    )

    expect(mockGlobalMapProps.initialViewState).toMatchObject({
      bounds: [-120, 37, -119, 38],
      fitBoundsOptions: { maxZoom: 12 }
    })
    expect(mockGlobalMapProps.showFullscreenControl).toBe(true)
    expect(mapMockState.sources).toHaveLength(1)
    expect(container.querySelector('[data-testid="source-child-areas-polygon"]')).toBeInTheDocument()
    expect(screen.getByTestId('layer-polygon')).toBeInTheDocument()

    rerender(<AreaMap area={area} subAreas={[]} focused={null} selected={null} />)
    expect(mockGlobalMapProps.initialViewState.fitBoundsOptions).toEqual({ maxZoom: 14, duration: 0 })
  })

  it('omits the boundary source when area metadata has no polygon', () => {
    const area = {
      areaName: 'Boulder',
      metadata: { bbox: [-1, -1, 1, 1], polygon: null }
    } as any
    render(<AreaMap area={area} subAreas={[]} focused={null} selected={null} />)
    expect(screen.queryByTestId('source-child-areas-polygon')).not.toBeInTheDocument()
  })

  it('renders CardGallery placeholder', () => {
    render(<CardGallery media={[]} />)
    expect(screen.getByText('TBD')).toBeInTheDocument()
  })

  it('renders MiniCarousel slides and next/prev controls', async () => {
    const user = userEvent.setup()
    const media = [
      { mediaUrl: '/one.jpg', width: 100, height: 100 },
      { mediaUrl: '/two.jpg', width: 100, height: 100 }
    ] as any

    const { container } = render(<MiniCarousel mediaList={media} />)
    expect(screen.getAllByRole('img')).toHaveLength(2)
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(2)
    expect(buttons[0]).toBeEnabled()
    expect(buttons[1]).toBeDisabled()

    await user.click(buttons[0])
    expect(mockEmblaApi.scrollPrev).toHaveBeenCalled()
    mockEmblaApi.scrollPrev.mockClear()
    fireEvent.click(buttons[0])
    expect(mockEmblaApi.scrollPrev).toHaveBeenCalledTimes(1)
    expect(mockEmblaApi.on).toHaveBeenCalledWith('reInit', expect.any(Function))
    expect(mockEmblaApi.on).toHaveBeenCalledWith('select', expect.any(Function))
    expect(container.querySelector('section')).toBeInTheDocument()
  })

  it('renders a single MiniCarousel slide without controls or with empty media', () => {
    const { container, rerender } = render(
      <MiniCarousel mediaList={[{ mediaUrl: '/single.jpg', width: 10, height: 10 }] as any} />
    )
    expect(screen.queryAllByRole('button')).toHaveLength(0)
    expect(screen.getByAltText('media')).toHaveAttribute('src', '/single.jpg')

    rerender(<MiniCarousel mediaList={[]} />)
    expect(container).toBeEmptyDOMElement()
  })
})
