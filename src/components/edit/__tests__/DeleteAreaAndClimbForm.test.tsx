import { screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import { useRouter } from 'next/navigation'
import { useSession, signIn } from 'next-auth/react'
import useUpdateAreasCmd from '../../../js/hooks/useUpdateAreasCmd'
import useUpdateClimbsCmd from '../../../js/hooks/useUpdateClimbsCmd'
import DeleteAreaAndClimbForm from '../DeleteAreaAndClimbForm'

const mockDeleteOneAreaCmd = jest.fn()
const mockDeleteClimbsCmd = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: jest.fn()
}))

jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signIn: jest.fn()
}))

jest.mock('../../../js/hooks/useUpdateAreasCmd', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    deleteOneAreaCmd: mockDeleteOneAreaCmd,
    deleteClimbsCmd: mockDeleteClimbsCmd
  }))
}))

jest.mock('../../../js/hooks/useUpdateClimbsCmd', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    deleteClimbsCmd: mockDeleteClimbsCmd
  }))
}))

const mockedUseRouter = useRouter as jest.Mock
const mockedUseSession = useSession as jest.Mock
const mockedSignIn = signIn as jest.Mock
const mockedUseUpdateAreasCmd = useUpdateAreasCmd as jest.Mock
const mockedUseUpdateClimbsCmd = useUpdateClimbsCmd as jest.Mock

describe('DeleteAreaAndClimbForm', () => {
  const refresh = jest.fn()
  const replace = jest.fn()
  let consoleErrorSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    refresh.mockReset()
    replace.mockReset()
    mockedUseRouter.mockReturnValue({ refresh, replace })
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { accessToken: 'token-123' }
    })
    mockedSignIn.mockResolvedValue(undefined)
    mockDeleteOneAreaCmd.mockResolvedValue(undefined)
    mockDeleteClimbsCmd.mockResolvedValue(undefined)
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  it('prompts unauthenticated users to sign in and renders checking state', async () => {
    mockedUseSession.mockReturnValue({ status: 'unauthenticated', data: null })

    render(
      <DeleteAreaAndClimbForm parentUuid='parent-1' uuid='area-1' name='Test Area' />
    )

    expect(screen.getByText('Checking authorization...')).toBeInTheDocument()
    await waitFor(() => expect(mockedSignIn).toHaveBeenCalledWith('auth0'))
  })

  it('localizes the prompt and validation while requiring the literal DELETE token', async () => {
    const user = userEvent.setup()
    render(<DeleteAreaAndClimbForm parentUuid='parent-1' uuid='area-1' name='Test Area' />, 'es')
    expect(screen.getByText(/Estás a punto de eliminar/)).toHaveTextContent('Test Area')
    await user.type(screen.getByRole('textbox'), 'eliminar')
    await user.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(await screen.findByText('Escribe DELETE en mayúsculas')).toBeInTheDocument()
    expect(mockDeleteOneAreaCmd).not.toHaveBeenCalled()
  })

  it('requires DELETE confirmation and deletes an area', async () => {
    const user = userEvent.setup()
    render(
      <DeleteAreaAndClimbForm parentUuid='parent-1' uuid='area-1' name='Test Area' />
    )

    expect(screen.getByText(/You're about to delete/)).toBeInTheDocument()
    expect(screen.getByText('Test Area')).toBeInTheDocument()
    expect(mockedUseUpdateAreasCmd).toHaveBeenCalledWith(expect.objectContaining({
      areaId: 'parent-1',
      accessToken: 'token-123'
    }))
    expect(mockedUseUpdateClimbsCmd).toHaveBeenCalledWith(expect.objectContaining({
      parentId: 'parent-1',
      accessToken: 'token-123'
    }))

    const input = screen.getByRole('textbox')
    await user.type(input, 'delete')
    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByText('Type DELETE in uppercase')).toBeInTheDocument()
    expect(mockDeleteOneAreaCmd).not.toHaveBeenCalled()

    await user.clear(input)
    await user.type(input, 'DELETE')
    await user.click(screen.getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(mockDeleteOneAreaCmd).toHaveBeenCalledWith({ uuid: 'area-1' }))
    expect(mockDeleteClimbsCmd).not.toHaveBeenCalled()
  })

  it('deletes a climb when isClimb is true', async () => {
    const user = userEvent.setup()
    render(
      <DeleteAreaAndClimbForm parentUuid='parent-1' uuid='climb-1' name='Test Climb' isClimb />
    )

    await user.type(screen.getByRole('textbox'), 'DELETE')
    await user.click(screen.getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(mockDeleteClimbsCmd).toHaveBeenCalledWith(['climb-1']))
    expect(mockDeleteOneAreaCmd).not.toHaveBeenCalled()
  })

  it('logs deletion errors', async () => {
    const user = userEvent.setup()
    mockDeleteOneAreaCmd.mockRejectedValue(new Error('delete failed'))
    render(
      <DeleteAreaAndClimbForm parentUuid='parent-1' uuid='area-1' name='Test Area' />
    )

    await user.type(screen.getByRole('textbox'), 'DELETE')
    await user.click(screen.getByRole('button', { name: 'Delete' }))

    await waitFor(() => {
      expect(consoleErrorSpy).toHaveBeenCalledWith('Error deleting climb/area:', expect.any(Error))
    })
  })

  it('runs success callbacks and optionally returns to the parent page', () => {
    const onSuccess = jest.fn()
    render(
      <DeleteAreaAndClimbForm
        parentUuid='parent-1'
        uuid='area-1'
        name='Test Area'
        returnToParentPageAfterDelete
        onSuccess={onSuccess}
      />
    )

    const areaHookProps = mockedUseUpdateAreasCmd.mock.calls[0][0]
    areaHookProps.onDeleteCompleted({ deleteOneArea: { uuid: 'area-1' } })

    expect(refresh).toHaveBeenCalled()
    expect(onSuccess).toHaveBeenCalled()
    expect(replace).toHaveBeenCalledWith('/crag/parent-1')
  })
})
