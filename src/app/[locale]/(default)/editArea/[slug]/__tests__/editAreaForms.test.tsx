import { fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { AreaNameForm } from '../general/components/AreaNameForm'
import { AreaDescriptionForm } from '../general/components/AreaDescriptionForm'
import { AreaLocationForm } from '../general/components/AreaLocationForm'
import { AreaLatLngForm } from '../general/components/AreaLatLngForm'
import { AddAreaForm } from '../general/components/AddAreaForm'
import { AreaTypeForm } from '../general/components/AreaTypeForm'
import useUpdateAreasCmd from '../../../../../../js/hooks/useUpdateAreasCmd'
import { useResponsive } from '../../../../../../js/hooks'

jest.mock('../../../../../../js/graphql/Client', () => ({}))
jest.mock('next-auth/react', () => ({
  useSession: jest.fn()
}))
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  notFound: jest.fn()
}))
jest.mock('../../../../../../js/hooks/useUpdateAreasCmd', () => ({
  __esModule: true,
  default: jest.fn()
}))
jest.mock('../../../../../../js/hooks', () => ({
  useResponsive: jest.fn()
}))
jest.mock('../general/components/AreaItem', () => ({
  EntityIcon: ({ type }: { type: string }) => <span data-testid={`entity-icon-${type}`}>{type}</span>
}))
jest.mock('../../../../../../components/maps/CoordinatePickerMap', () => ({
  CoordinatePickerMap: ({ onCoordinateConfirmed }: any) => (
    <div data-testid='coordinate-picker-map'>
      <button type='button' onClick={onCoordinateConfirmed}>Confirm Coordinates</button>
    </div>
  )
}))
jest.mock('../../../../../../components/ui/form/MarkdownTextArea', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const { useController } = jest.requireActual<typeof import('react-hook-form')>('react-hook-form')
  return {
    MarkdownTextArea: ({ name, label, rules }: any) => {
      const { field } = useController({ name, rules })
      return React.createElement(
        'div',
        null,
        React.createElement('label', null, label),
        React.createElement('textarea', {
          ...field,
          'aria-label': name,
          value: field.value ?? ''
        })
      )
    }
  }
})

const mockedUseSession = useSession as jest.Mock
const mockedUseRouter = useRouter as jest.Mock
const mockedUseUpdateAreasCmd = useUpdateAreasCmd as jest.Mock
const mockedUseResponsive = useResponsive as jest.Mock

let mockUpdateOneAreaCmd: jest.Mock
let mockAddOneAreaCmd: jest.Mock
let lastHookOptions: any
const mockRefresh = jest.fn()

describe('edit area general forms', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUpdateOneAreaCmd = jest.fn().mockResolvedValue(undefined)
    mockAddOneAreaCmd = jest.fn().mockResolvedValue(undefined)
    lastHookOptions = null
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { accessToken: 'token-123' }
    })
    mockedUseRouter.mockReturnValue({ refresh: mockRefresh })
    mockedUseResponsive.mockReturnValue({ isMobile: false, isTablet: false, isDesktop: true })
    mockedUseUpdateAreasCmd.mockImplementation((options: any) => {
      lastHookOptions = options
      return {
        updateOneAreaCmd: mockUpdateOneAreaCmd,
        addOneAreaCmd: mockAddOneAreaCmd
      }
    })
  })

  it('submits area name updates', async () => {
    const user = userEvent.setup()
    render(<AreaNameForm initialValue='Old Name' uuid='area-1' />)

    expect(screen.getByText('Area name')).toBeInTheDocument()
    expect(screen.getByText('Please use 120 characters at maximum.')).toBeInTheDocument()
    const input = screen.getByLabelText('This is the name of the climbing area.')
    expect(input).toHaveValue('Old Name')
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()

    await user.clear(input)
    await user.type(input, 'New Area Name')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(mockUpdateOneAreaCmd).toHaveBeenCalledWith({ areaName: 'New Area Name' })
    })
    expect(lastHookOptions).toEqual({ areaId: 'area-1', accessToken: 'token-123' })
  })

  it('submits area description updates', async () => {
    const user = userEvent.setup()
    render(<AreaDescriptionForm initialValue='Old description' uuid='area-1' />)

    expect(screen.getByText('Description')).toBeInTheDocument()
    expect(screen.getByText(/You can use markdown syntax/)).toBeInTheDocument()
    const textarea = screen.getByLabelText('description')
    expect(textarea).toHaveValue('Old description')

    await user.clear(textarea)
    await user.type(textarea, 'Updated description')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(mockUpdateOneAreaCmd).toHaveBeenCalledWith({ description: 'Updated description' })
    })
  })

  it('submits area location updates', async () => {
    const user = userEvent.setup()
    render(<AreaLocationForm initialValue='Old location' uuid='area-1' />)

    expect(screen.getByText('Location')).toBeInTheDocument()
    const textarea = screen.getByLabelText('areaLocation')
    expect(textarea).toHaveValue('Old location')
    await user.clear(textarea)
    await user.type(textarea, 'Updated location')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(mockUpdateOneAreaCmd).toHaveBeenCalledWith({ areaLocation: 'Updated location' })
    })
  })

  it('submits lat/lng form coordinates and opens coordinate picker', async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <AreaLatLngForm initLat={37.8} initLng={-119.5} uuid='area-1' isLeaf areaName='Yosemite' />
    )

    expect(screen.getByText('Coordinates')).toBeInTheDocument()
    const input = screen.getByLabelText('Coordinates in latitude, longitude format.')
    expect(input).toHaveValue('37.8,-119.5')

    await user.click(screen.getByRole('button', { name: 'Coordinate Picker' }))
    expect(screen.getByTestId('coordinate-picker-map')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Confirm Coordinates' }))

    await user.clear(input)
    await user.type(input, '46.0,11.0')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => {
      expect(mockUpdateOneAreaCmd).toHaveBeenCalledWith({ lat: 46, lng: 11 })
    })

    rerender(
      <AreaLatLngForm initLat={37.8} initLng={-119.5} uuid='area-1' isLeaf={false} areaName='Yosemite' />
    )
    expect(screen.getByText("Coordinates field available only when area type is either 'Crag' or 'Boulder'.")).toBeInTheDocument()
    expect(screen.queryByLabelText('Coordinates in latitude, longitude format.')).not.toBeInTheDocument()
  })

  it('adds child areas for editable areas and refreshes the router', async () => {
    const user = userEvent.setup()
    const area: any = { uuid: 'parent-1', metadata: { isBoulder: false, leaf: false } }
    render(<AddAreaForm area={area} />)

    expect(screen.getByText('Add new area')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    const input = screen.getByLabelText('Enter the area name.')
    expect(input).toBeEnabled()
    await user.type(input, 'New Subarea')
    fireEvent.click(screen.getAllByRole('radio')[2])
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(mockAddOneAreaCmd).toHaveBeenCalledWith({
        name: 'New Subarea',
        parentUuid: 'parent-1',
        isBoulder: true,
        isLeaf: true
      })
    })
    expect(mockRefresh).toHaveBeenCalled()
  })

  it('disables add child area form for crag and boulder areas', () => {
    const { rerender } = render(
      <AddAreaForm area={{ uuid: 'crag-1', metadata: { isBoulder: false, leaf: true } } as any} />
    )
    expect(screen.getByRole('alert')).toHaveTextContent(/Adding new child areas is not allowed/)
    expect(screen.getByLabelText('Enter the area name.')).toBeDisabled()
    expect(screen.getAllByRole('radio')[0]).toBeDisabled()

    rerender(
      <AddAreaForm area={{ uuid: 'boulder-1', metadata: { isBoulder: true, leaf: true } } as any} />
    )
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getAllByRole('radio')[0]).toBeDisabled()
  })

  it('changes area type only when there are no climbs or child areas', async () => {
    const user = userEvent.setup()
    const editableArea: any = {
      uuid: 'area-1',
      climbs: [],
      children: [],
      metadata: { leaf: false, isBoulder: false }
    }
    const { rerender } = render(<AreaTypeForm area={editableArea} />)

    expect(screen.getByText('Area Type')).toBeInTheDocument()
    expect(screen.getAllByRole('radio')[0]).toBeChecked()
    fireEvent.click(screen.getAllByRole('radio')[1])
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(mockUpdateOneAreaCmd).toHaveBeenCalledWith({
        uuid: 'area-1',
        isBoulder: false,
        isLeaf: true
      })
    })
    expect(mockRefresh).toHaveBeenCalled()

    rerender(
      <AreaTypeForm
        area={{
          ...editableArea,
          climbs: [{ id: 'c1' }]
        }}
      />
    )
    expect(screen.getAllByRole('radio')[0]).toBeDisabled()
    expect(screen.getAllByRole('radio')[1]).toBeDisabled()

    rerender(
      <AreaTypeForm
        area={{
          ...editableArea,
          children: [{ uuid: 'child-1' }]
        }}
      />
    )
    expect(screen.getAllByRole('radio')[0]).toBeDisabled()
  })

  it('submits boulder to general area designation change', async () => {
    const user = userEvent.setup()
    const boulderArea: any = {
      uuid: 'boulder-1',
      climbs: [],
      children: [],
      metadata: { leaf: true, isBoulder: true }
    }
    render(<AreaTypeForm area={boulderArea} />)
    expect(screen.getAllByRole('radio')[2]).toBeChecked()
    fireEvent.click(screen.getAllByRole('radio')[0])
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => {
      expect(mockUpdateOneAreaCmd).toHaveBeenCalledWith({
        uuid: 'boulder-1',
        isBoulder: false,
        isLeaf: false
      })
    })
  })
})
