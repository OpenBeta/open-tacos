import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import { useSession, signIn } from 'next-auth/react'
import AddChildAreaForm, { AddSucessAlert, AddErrorAlert } from '../AddChildAreaForm'
import useUpdateAreasCmd from '../../../js/hooks/useUpdateAreasCmd'

jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signIn: jest.fn()
}))
jest.mock('../../../js/hooks/useUpdateAreasCmd', () => ({
  __esModule: true,
  default: jest.fn()
}))
jest.mock('../../../app/[locale]/(default)/editArea/[slug]/general/components/AreaItem', () => ({
  EntityIcon: ({ type }: { type: string }) => <span data-testid={`entity-icon-${type}`}>{type}</span>
}))
jest.mock('../alerts/Alerts', () => ({
  __esModule: true,
  SuccessAlert: ({ description, children }: any) => (
    <div data-testid='success-alert'>{description}{children}</div>
  ),
  ErrorAlert: ({ description }: any) => <div data-testid='error-alert'>{description}</div>,
  AlertAction: ({ children, className, onClick }: any) => (
    <button data-testid='alert-action' className={className} onClick={onClick}>{children}</button>
  )
}))

const mockedUseSession = useSession as jest.Mock
const mockedSignIn = signIn as jest.Mock
const mockedUseUpdateAreasCmd = useUpdateAreasCmd as jest.Mock

let mockAddOneAreaCmd: jest.Mock
let lastHookOptions: any

describe('AddChildAreaForm wizard', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockAddOneAreaCmd = jest.fn().mockResolvedValue(undefined)
    lastHookOptions = null
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { accessToken: 'token-123' }
    })
    mockedSignIn.mockResolvedValue(undefined)
    mockedUseUpdateAreasCmd.mockImplementation((options: any) => {
      lastHookOptions = options
      return { addOneAreaCmd: mockAddOneAreaCmd }
    })
  })

  it('redirects unauthenticated users to sign in', async () => {
    mockedUseSession.mockReturnValue({ status: 'unauthenticated', data: null })
    render(<AddChildAreaForm parentName='Yosemite' parentUuid='parent-1' />)

    expect(screen.getByText('Checking authorization...')).toBeInTheDocument()
    await waitFor(() => expect(mockedSignIn).toHaveBeenCalledWith('auth0'))
    expect(screen.queryByText('Add area')).not.toBeInTheDocument()
  })

  it('validates area name and area type before submitting', async () => {
    const user = userEvent.setup()
    render(<AddChildAreaForm parentName='Yosemite' parentUuid='parent-1' />)

    await waitFor(() => expect(screen.getByText('Add area')).toBeInTheDocument())
    expect(screen.getByLabelText('Parent:')).toBeDisabled()
    expect(screen.getByLabelText('Parent:')).toHaveValue('Yosemite')

    const nameInput = screen.getByLabelText('Name: *')
    await user.click(screen.getByRole('button', { name: 'Add area' }))
    expect(await screen.findByText('Minimum 2 letters.')).toBeInTheDocument()
    expect(screen.getByText('Please select an area type')).toBeInTheDocument()

    fireEvent.change(nameInput, { target: { value: 'A' } })
    await user.click(screen.getByRole('button', { name: 'Add area' }))
    expect(await screen.findByText('Minimum 2 letters.')).toBeInTheDocument()

    fireEvent.change(nameInput, { target: { value: '@bad' } })
    await user.click(screen.getByRole('button', { name: 'Add area' }))
    expect(await screen.findByText("First letter can't be: @ % ^ & ( ) - + = ~ `")).toBeInTheDocument()

    fireEvent.change(nameInput, { target: { value: 'x'.repeat(3501) } })
    await user.click(screen.getByRole('button', { name: 'Add area' }))
    expect(await screen.findByText(/Too long\.\s+Maximuim 3500 letters\./)).toBeInTheDocument()
    expect(mockAddOneAreaCmd).not.toHaveBeenCalled()
  })

  it('submits a boulder/crag/area designation and shows confirmation step', async () => {
    const user = userEvent.setup()
    const onSuccess = jest.fn()
    render(<AddChildAreaForm parentName='Yosemite' parentUuid='parent-1' onSuccess={onSuccess} />)

    await waitFor(() => expect(screen.getByText('Add area')).toBeInTheDocument())
    await user.type(screen.getByLabelText('Name: *'), 'New Crag')
    await user.click(screen.getAllByRole('radio')[1])
    await user.click(screen.getByRole('button', { name: 'Add area' }))

    await waitFor(() => {
      expect(mockAddOneAreaCmd).toHaveBeenCalledWith({
        name: 'New Crag',
        parentUuid: 'parent-1',
        isBoulder: false,
        isLeaf: true
      })
    })
    expect(mockedUseUpdateAreasCmd).toHaveBeenCalledWith(expect.objectContaining({
      areaId: 'parent-1',
      accessToken: 'token-123'
    }))

    act(() => {
      lastHookOptions.onAddCompleted({ uuid: 'area-9', areaName: 'New Crag' })
    })
    expect(onSuccess).toHaveBeenCalled()

    expect(screen.getByText(/added\.\s+Thank you for your contribution!/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add more' })).toBeInTheDocument()
    const viewLink = screen.getByText('View area').closest('a')
    expect(viewLink).toHaveAttribute('href', '/areas/area-9')

    await user.click(screen.getByRole('button', { name: 'Add more' }))
    expect(screen.getByText('Add area')).toBeInTheDocument()
  })

  it('submits boulder and area designations', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<AddChildAreaForm parentName='Yosemite' parentUuid='parent-1' />)
    await waitFor(() => expect(screen.getByText('Add area')).toBeInTheDocument())
    await user.type(screen.getByLabelText('Name: *'), 'Boulder')
    await user.click(screen.getAllByRole('radio')[2])
    await user.click(screen.getByRole('button', { name: 'Add area' }))
    await waitFor(() => {
      expect(mockAddOneAreaCmd).toHaveBeenCalledWith({
        name: 'Boulder',
        parentUuid: 'parent-1',
        isBoulder: true,
        isLeaf: true
      })
    })
    unmount()

    render(<AddChildAreaForm parentName='Yosemite' parentUuid='parent-1' />)
    await waitFor(() => expect(screen.getByText('Add area')).toBeInTheDocument())
    await user.type(screen.getByLabelText('Name: *'), 'Sub Area')
    await user.click(screen.getAllByRole('radio')[0])
    await user.click(screen.getByRole('button', { name: 'Add area' }))
    await waitFor(() => {
      expect(mockAddOneAreaCmd).toHaveBeenLastCalledWith({
        name: 'Sub Area',
        parentUuid: 'parent-1',
        isBoulder: false,
        isLeaf: false
      })
    })
  })

  it('renders success and error alerts with friendly error messages', async () => {
    const user = userEvent.setup()
    const onContinue = jest.fn()
    const log = jest.spyOn(console, 'log').mockImplementation(() => {})

    const { rerender } = render(
      <AddSucessAlert areaName='New Area' uuid='area-9' onContinue={onContinue} />
    )
    expect(screen.getByTestId('success-alert')).toHaveTextContent(/New Area added\.\s+Thank you for your contribution!/)
    expect(screen.getByText('View area').closest('a')).toHaveAttribute('href', '/areas/area-9')
    await user.click(screen.getByTestId('alert-action'))
    expect(onContinue).toHaveBeenCalled()

    rerender(<AddErrorAlert message='E11000 duplicate key' />)
    expect(screen.getByTestId('error-alert')).toHaveTextContent('An area with the same name already exists.')
    expect(screen.getByTestId('error-alert')).toHaveTextContent('Click Ok and try again.')
    expect(log).toHaveBeenCalledWith('#error', 'E11000 duplicate key')

    rerender(<AddErrorAlert message='Network failed' />)
    expect(screen.getByTestId('error-alert')).toHaveTextContent('Network failed')
    log.mockRestore()
  })

  it('allows clicking area links and prevents event propagation', async () => {
    const onClick = jest.fn()
    render(
      <div onClick={onClick}>
        <AddSucessAlert areaName='New Area' uuid='area-9' onContinue={jest.fn()} />
      </div>
    )
    const link = screen.getByText('New Area').closest('a') as HTMLElement
    fireEvent.click(link)
    expect(onClick).not.toHaveBeenCalled()
  })
})
