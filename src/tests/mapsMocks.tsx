import React from 'react'

export interface MapMockState {
  mapProps: Record<string, any>
  mapElements: Array<Record<string, any>>
  refApi: Record<string, jest.Mock>
  layers: Array<Record<string, any>>
  sources: Array<Record<string, any>>
  markers: Array<Record<string, any>>
  controls: Record<string, Record<string, any>>
}

export const mapMockState: MapMockState = {
  mapProps: {},
  mapElements: [],
  refApi: {},
  layers: [],
  sources: [],
  markers: [],
  controls: {}
}

export function resetMapMockState (): void {
  mapMockState.mapProps = {}
  mapMockState.mapElements = []
  mapMockState.refApi = {
    getSource: jest.fn(),
    easeTo: jest.fn(),
    fitBounds: jest.fn(),
    jumpTo: jest.fn()
  }
  mapMockState.layers = []
  mapMockState.sources = []
  mapMockState.markers = []
  mapMockState.controls = {}
}

resetMapMockState()

const displayName = 'MapLibMock'

const MockMap = React.forwardRef<unknown, Record<string, any>>((props, ref) => {
  mapMockState.mapProps = props
  mapMockState.mapElements.push(props)
  React.useImperativeHandle(ref, () => mapMockState.refApi)
  return React.createElement('div', { 'data-testid': props.id ?? 'mock-map' }, props.children)
})
MockMap.displayName = displayName

const MockSource: React.FC<Record<string, any>> = (props) => {
  mapMockState.sources.push(props)
  return React.createElement(
    'div',
    { 'data-testid': `source-${String(props.id ?? '')}`, 'data-source-type': props.type },
    props.children
  )
}

const MockLayer: React.FC<Record<string, any>> = (props) => {
  mapMockState.layers.push(props)
  return React.createElement('div', {
    'data-testid': `layer-${String(props.id ?? '')}`,
    'data-layer-type': props.type
  })
}

const MockMarker: React.FC<Record<string, any>> = (props) => {
  mapMockState.markers.push(props)
  return React.createElement(
    'div',
    {
      'data-testid': 'mock-marker',
      'data-longitude': String(props.longitude),
      'data-latitude': String(props.latitude)
    },
    props.children
  )
}

function mockControl (name: string): React.FC<Record<string, any>> {
  const Control: React.FC<Record<string, any>> = (props) => {
    mapMockState.controls[name] = props
    return React.createElement('div', { 'data-testid': `control-${name}` })
  }
  Control.displayName = name
  return Control
}

export function createMapMock (): Record<string, any> {
  return {
    __esModule: true,
    default: MockMap,
    Map: MockMap,
    Source: MockSource,
    Layer: MockLayer,
    Marker: MockMarker,
    FullscreenControl: mockControl('fullscreen'),
    ScaleControl: mockControl('scale'),
    NavigationControl: mockControl('navigation'),
    GeolocateControl: mockControl('geolocate')
  }
}
