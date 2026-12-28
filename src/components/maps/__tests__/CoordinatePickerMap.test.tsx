import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { CoordinatePickerMap } from '../CoordinatePickerMap'
import { MAP_STYLES } from '../MapSelector'
import { mapMockState, resetMapMockState } from '../../../tests/mapsMocks'

import type { JSX } from 'react'

const mockUseResponsive = jest.fn(() => ({ isMobile: false, isTablet: false, isDesktop: true }))

jest.mock('react-map-gl/maplibre', () => jest.requireActual('../../../tests/mapsMocks').createMapMock())
jest.mock('next/dynamic', () => ({
  __esModule: true,
  default: () => () => <div data-testid='lazy-component' />
}))
jest.mock('../../../js/hooks/useResponsive', () => ({
  __esModule: true,
  default: () => mockUseResponsive()
}))
jest.mock('use-debounce', () => ({
  useDebouncedCallback: (fn: (...args: any[]) => void) => fn
}))
jest.mock('../MapLayersSelector', () => ({
  __esModule: true,
  default: ({ emit }: any) => (
    <button type='button' onClick={() => emit('satellite')}>Emit Satellite Style</button>
  )
}))
jest.mock('../../ui/micro/AlertDialogue', () => ({
  __esModule: true,
  default: ({ children, button, onConfirm, onCancel, customPositionClasses }: any) => (
    <div data-testid='alert-dialog' data-position={customPositionClasses}>
      {button}
      <div data-testid='dialog-body'>{children}</div>
      <button type='button' onClick={onConfirm}>Confirm</button>
      <button type='button' onClick={onCancel}>Cancel</button>
    </div>
  )
}))

function FormWrapper ({
  children,
  latlngStr
}: {
  children: React.ReactNode
  latlngStr?: string
}): JSX.Element {
  const form = useForm({ defaultValues: { latlngStr } })
  return (
    <FormProvider {...form}>
      {children}
      <FormValue />
    </FormProvider>
  )
}

function FormValue (): JSX.Element {
  const value = useWatch({ name: 'latlngStr' })
  return <span data-testid='form-value'>{value ?? 'undefined'}</span>
}

function renderPicker (props: { latlngStr?: string, onCoordinateConfirmed?: jest.Mock } = {}): void {
  const { onCoordinateConfirmed = jest.fn() } = props
  render(
    <FormWrapper latlngStr={props.latlngStr}>
      <CoordinatePickerMap onCoordinateConfirmed={onCoordinateConfirmed} />
    </FormWrapper>
  )
}

describe('CoordinatePickerMap', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetMapMockState()
    mockUseResponsive.mockReturnValue({ isMobile: false, isTablet: false, isDesktop: true })
  })

  it('initializes from form coordinates, renders control and pins, and jumps on load', async () => {
    renderPicker({ latlngStr: '37.80000,-119.50000' })

    await waitFor(() => {
      expect(screen.getByTestId('mock-marker')).toHaveAttribute('data-latitude', '37.8')
    })
    expect(screen.getByTestId('mock-marker')).toHaveAttribute('data-longitude', '-119.5')
    expect(mapMockState.mapProps).toMatchObject({
      id: 'coordinate-picker-map',
      mapStyle: MAP_STYLES.light.style,
      cursor: 'default',
      initialViewState: { longitude: -119.5, latitude: 37.8, zoom: 14 }
    })
    expect(screen.getAllByTestId('control-scale')).toHaveLength(2)
    expect(screen.getByTestId('control-navigation')).toBeInTheDocument()
    expect(screen.getByTestId('control-geolocate')).toBeInTheDocument()
    expect(screen.getByTestId('alert-dialog')).toHaveAttribute(
      'data-position',
      'fixed bottom-1/4 left-1/2 transform -translate-x-1/2'
    )
    expect(screen.getByTestId('dialog-body')).toHaveTextContent(/^Coordinates:\s*$/)

    const mapInstance = { jumpTo: jest.fn() }
    act(() => {
      mapMockState.mapProps.onLoad({ target: mapInstance })
    })
    expect(mapInstance.jumpTo).toHaveBeenCalledWith({
      center: { lat: 37.8, lng: -119.5 },
      zoom: 14
    })

    act(() => {
      mapMockState.mapProps.onLoad({ target: null })
    })

    act(() => {
      mapMockState.mapProps.onDragStart()
    })
    expect(mapMockState.mapProps.cursor).toBe('move')
    act(() => {
      mapMockState.mapProps.onDragEnd()
    })
    expect(mapMockState.mapProps.cursor).toBe('default')
  })

  it('does not jump on load without initial coordinates', () => {
    renderPicker({ latlngStr: undefined })
    expect(screen.queryByTestId('mock-marker')).not.toBeInTheDocument()
    expect(screen.getByTestId('form-value')).toHaveTextContent('undefined')

    const mapInstance = { jumpTo: jest.fn() }
    act(() => {
      mapMockState.mapProps.onLoad({ target: mapInstance })
    })
    expect(mapInstance.jumpTo).not.toHaveBeenCalled()
    expect(mapMockState.mapProps.initialViewState).toEqual({
      longitude: undefined,
      latitude: undefined,
      zoom: 14
    })
  })

  it('selects a map click location, opens confirmation and writes form value on confirm', async () => {
    const user = userEvent.setup()
    const onCoordinateConfirmed = jest.fn()
    renderPicker({ latlngStr: '37.80000,-119.50000', onCoordinateConfirmed })
    const clickSpy = jest.spyOn(HTMLButtonElement.prototype, 'click')

    act(() => {
      mapMockState.mapProps.onClick({ lngLat: { lng: -120, lat: 38 } })
    })

    const markers = screen.getAllByTestId('mock-marker')
    expect(markers).toHaveLength(2)
    expect(markers[1]).toHaveAttribute('data-longitude', '-120')
    expect(markers[1]).toHaveAttribute('data-latitude', '38')
    expect(screen.getByTestId('dialog-body')).toHaveTextContent('Coordinates: 38.00000, -120.00000')
    expect(clickSpy).toHaveBeenCalled()
    clickSpy.mockRestore()

    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    expect(screen.getByTestId('form-value')).toHaveTextContent('38.00000,-120.00000')
    expect(onCoordinateConfirmed).toHaveBeenCalledTimes(1)
  })

  it('clears an unconfirmed selection on cancel', async () => {
    const user = userEvent.setup()
    const onCoordinateConfirmed = jest.fn()
    mockUseResponsive.mockReturnValue({ isMobile: true, isTablet: false, isDesktop: false })
    renderPicker({ latlngStr: '37.80000,-119.50000', onCoordinateConfirmed })
    await waitFor(() => expect(screen.getAllByTestId('mock-marker')).toHaveLength(1))

    expect(screen.getByTestId('alert-dialog')).toHaveAttribute(
      'data-position',
      'fixed bottom-2 left-1/2 transform -translate-x-1/2'
    )

    act(() => {
      mapMockState.mapProps.onClick({ lngLat: { lng: -121, lat: 39 } })
    })
    expect(screen.getAllByTestId('mock-marker')).toHaveLength(2)
    expect(screen.getByTestId('dialog-body')).toHaveTextContent('Coordinates: 39.00000, -121.00000')

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getAllByTestId('mock-marker')).toHaveLength(1)
    expect(screen.getByTestId('dialog-body')).toHaveTextContent(/^Coordinates:\s*$/)
    expect(screen.getByTestId('form-value')).toHaveTextContent('37.80000,-119.50000')
    expect(onCoordinateConfirmed).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    expect(onCoordinateConfirmed).not.toHaveBeenCalled()
  })

  it('updates coordinates from geolocation events', async () => {
    renderPicker({ latlngStr: '37.80000,-119.50000' })
    await waitFor(() => expect(screen.getAllByTestId('mock-marker')).toHaveLength(1))

    act(() => {
      mapMockState.controls.geolocate.onGeolocate({
        coords: { longitude: -119.6, latitude: 37.9 }
      })
    })
    await waitFor(() => expect(screen.getAllByTestId('mock-marker')).toHaveLength(2))
    expect(screen.getByTestId('dialog-body')).toHaveTextContent('Coordinates: 37.90000, -119.60000')
  })

  it('changes the map style when the layers selector emits', async () => {
    const user = userEvent.setup()
    renderPicker({ latlngStr: '37.80000,-119.50000' })

    await user.click(screen.getByRole('button', { name: 'Emit Satellite Style' }))
    expect(mapMockState.mapProps.mapStyle).toEqual(MAP_STYLES.satellite.style)

    fireEvent.click(screen.getByRole('button', { name: 'Emit Satellite Style' }))
    expect(mapMockState.mapProps.mapStyle).toEqual(MAP_STYLES.satellite.style)
  })
})
