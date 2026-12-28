import { act, fireEvent, screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { RecentContributionsMap } from '../RecentContributionsMap'
import {
  clusterCountLayer,
  clusterLayer,
  labelLayer,
  RecentEditsLayer,
  UnclusteredSource
} from '../MapboxLayers'
import { mapMockState, resetMapMockState } from '../../../../../../tests/mapsMocks'

jest.mock('react-map-gl/maplibre', () => jest.requireActual('../../../../../../tests/mapsMocks').createMapMock())
jest.mock('react-map-gl', () => jest.requireActual('../../../../../../tests/mapsMocks').createMapMock())
jest.mock('maplibre-gl', () => ({}))
jest.mock('../../../../../../components/edit/RecentChangeHistory', () => ({
  ChangesetCard: ({ changeset }: any) => <div data-testid='changeset-card'>{changeset.id}</div>
}))

function makeChangeset (id: string, fullDocuments: any[]): any {
  return {
    id,
    createdAt: new Date('2024-01-01T00:00:00Z'),
    editedByUser: { displayName: 'Tester' },
    operation: 1,
    changes: fullDocuments.map(fullDocument => ({ fullDocument }))
  }
}

const history = [
  makeChangeset('cs-1', [
    { areaName: 'Yosemite', metadata: { lat: 37.8, lng: -119.5 } }
  ]),
  makeChangeset('cs-2', [
    { name: 'Half Dome', metadata: { lat: 37.9, lng: -119.6 } }
  ]),
  makeChangeset('cs-3', [
    { name: 'No coordinates' },
    { name: 'Second Feature', metadata: { lat: 38.1, lng: -119.2 } }
  ]),
  makeChangeset('cs-4', [
    { metadata: { lat: null, lng: null } }
  ])
]

describe('RecentContributionsMap and Mapbox layers', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetMapMockState()
  })

  it('builds map features from changeset metadata and renders geojson sources', () => {
    render(<RecentContributionsMap history={history} />)

    const historySource = mapMockState.sources.find(source => source.id === 'history')
    const areasSource = mapMockState.sources.find(source => source.id === 'areas')
    expect(historySource?.type).toBe('geojson')
    expect(historySource?.data.features).toHaveLength(3)
    expect(historySource?.data.features.map((f: any) => f.properties)).toEqual([
      { historyIndex: 0, name: 'Yosemite' },
      { historyIndex: 1, name: 'Half Dome' },
      { historyIndex: 2, name: 'Second Feature' }
    ])
    expect(areasSource?.cluster).toBe(true)
    expect(areasSource?.data.features).toHaveLength(3)

    expect(mapMockState.layers.map(layer => layer.id).sort((a: string, b: string) => a.localeCompare(b))).toEqual(['cluster-count', 'clusters', 'recent-edits'])
    expect(mapMockState.mapProps).toMatchObject({
      reuseMaps: true,
      cooperativeGestures: true,
      mapStyle: 'https://tiles.openfreemap.org/styles/positron',
      interactiveLayerIds: ['recent-edits', 'clusters']
    })
    expect(mapMockState.mapProps.initialViewState).toEqual({
      bounds: [-119.6, 37.8, -119.2, 38.1],
      fitBoundsOptions: { padding: 50 }
    })
    expect(screen.getByTestId('control-fullscreen')).toBeInTheDocument()
    expect(screen.getByTestId('control-navigation')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument()
  })

  it('resets the map bounds', () => {
    render(<RecentContributionsMap history={history} />)
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(mapMockState.refApi.fitBounds).toHaveBeenCalledWith(
      [-119.6, 37.8, -119.2, 38.1],
      { padding: 50 }
    )
  })

  it('shows a marker and change panel for label clicks and clears them', async () => {
    render(<RecentContributionsMap history={history} />)

    const feature = {
      type: 'Feature',
      id: 0,
      geometry: { type: 'Point', coordinates: [-119.5, 37.8] },
      properties: { historyIndex: 0, name: 'Yosemite' }
    }
    await act(async () => {
      await mapMockState.mapProps.onClick({
        features: [{ ...feature, layer: { id: labelLayer.id } }],
        lngLat: { lng: -119.5, lat: 37.8 }
      })
    })

    expect(screen.getByTestId('mock-marker')).toHaveAttribute('data-longitude', '-119.5')
    expect(screen.getByTestId('mock-marker')).toHaveAttribute('data-latitude', '37.8')
    expect(screen.getByTestId('changeset-card')).toHaveTextContent('cs-1')

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByTestId('changeset-card')).not.toBeInTheDocument()
  })

  it('zooms into clusters when clicking cluster features and ignores plain clicks', async () => {
    const getClusterExpansionZoom = jest.fn().mockResolvedValue(11)
    const source = { getClusterExpansionZoom }
    mapMockState.refApi.getSource.mockReturnValue(source)
    render(<RecentContributionsMap history={history} />)

    await act(async () => {
      await mapMockState.mapProps.onClick({
        features: [{ layer: { id: 'clusters' }, properties: { cluster_id: 42 }, geometry: { type: 'Point', coordinates: [-119.4, 38] } }],
        lngLat: { lng: -119.4, lat: 38 }
      })
    })
    expect(mapMockState.refApi.getSource).toHaveBeenCalledWith('areas')
    expect(getClusterExpansionZoom).toHaveBeenCalledWith(42)
    expect(mapMockState.refApi.easeTo).toHaveBeenCalledWith({
      center: [-119.4, 38],
      zoom: 11,
      duration: 800
    })
    expect(screen.queryByTestId('changeset-card')).not.toBeInTheDocument()

    mapMockState.refApi.easeTo.mockClear()
    await act(async () => {
      await mapMockState.mapProps.onClick({
        features: [{ layer: { id: 'clusters' }, properties: {}, geometry: { type: 'Point', coordinates: [0, 0] } }],
        lngLat: { lng: 0, lat: 0 }
      })
    })
    await act(async () => {
      await mapMockState.mapProps.onClick({ features: [], lngLat: { lng: 0, lat: 0 } })
    })
    expect(mapMockState.refApi.easeTo).not.toHaveBeenCalled()
    expect(screen.queryByTestId('mock-marker')).not.toBeInTheDocument()
  })

  it('renders Mapbox layer null guards and layer definitions', () => {
    const fc = { type: 'FeatureCollection', features: [] } as any
    const { container, rerender } = render(
      <>
        <UnclusteredSource geojson={fc} />
        <RecentEditsLayer geojson={fc} />
      </>
    )
    expect(mapMockState.sources.map(source => source.id)).toEqual(['history', 'areas'])
    expect(mapMockState.layers).toHaveLength(3)

    mapMockState.sources = []
    mapMockState.layers = []
    rerender(
      <>
        <UnclusteredSource geojson={null as any} />
        <RecentEditsLayer geojson={null as any} />
      </>
    )
    expect(mapMockState.sources).toHaveLength(0)
    expect(container).toBeEmptyDOMElement()
    expect(labelLayer.id).toBe('recent-edits')
    expect(clusterLayer.id).toBe('clusters')
    expect(clusterCountLayer.filter).toEqual(['has', 'point_count'])
  })
})
