import { fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { useSession, signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { UsernameChangeForm } from '../UsernameChangeForm'
import useUserProfileCmd from '../../../../js/hooks/useUserProfileCmd'

jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signIn: jest.fn()
}))
jest.mock('next/navigation', () => ({
  useRouter: jest.fn()
}))
jest.mock('react-toastify', () => ({
  toast: {
    info: jest.fn(),
    error: jest.fn()
  }
}))
jest.mock('../../../../js/hooks/useUserProfileCmd', () => ({
  __esModule: true,
  default: jest.fn()
}))
jest.mock('../../../ui/Tooltip', () => ({
  __esModule: true,
  default: ({ children }: any) => <span>{children}</span>
}))

const mockedUseSession = useSession as jest.Mock
const mockedSignIn = signIn as jest.Mock
const mockedUseRouter = useRouter as jest.Mock
const mockedUseUserProfileCmd = useUserProfileCmd as jest.Mock

const mockGetUsernameById = jest.fn()
const mockUpdateUsername = jest.fn()
const mockDoesUsernameExist = jest.fn()

describe('UsernameChangeForm availability regression (#1516)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: {
        accessToken: 'token',
        user: {
          metadata: { uuid: 'user-1' },
          email: 'alice@example.com',
          image: 'https://example.com/avatar.png'
        }
      }
    })
    mockedSignIn.mockResolvedValue(undefined)
    mockedUseRouter.mockReturnValue({ push: jest.fn() })
    mockGetUsernameById.mockResolvedValue({
      userUuid: 'user-1',
      username: 'old_name',
      lastUpdated: new Date('2026-01-01T00:00:00Z')
    })
    mockUpdateUsername.mockResolvedValue(undefined)
    mockDoesUsernameExist.mockResolvedValue(false)
    mockedUseUserProfileCmd.mockReturnValue({
      getUsernameById: mockGetUsernameById,
      updateUsername: mockUpdateUsername,
      doesUsernameExist: mockDoesUsernameExist
    })
  })

  async function renderAndType (value: string): Promise<void> {
    render(<UsernameChangeForm />)
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'New username' })).toHaveValue('old_name')
    })
    fireEvent.change(screen.getByRole('textbox', { name: 'New username' }), { target: { value } })
  }

  it('shows checking state and reports taken usernames', async () => {
    mockDoesUsernameExist.mockResolvedValue(true)
    await renderAndType('taken_name')
    expect(screen.getByText('Checking username availability...')).toBeInTheDocument()
    expect(await screen.findByText('Username already exists')).toBeInTheDocument()
    expect(mockDoesUsernameExist).toHaveBeenCalledWith('taken_name')
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  })

  it('reports service error states and rejected checks', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    mockDoesUsernameExist.mockResolvedValueOnce('error')
    await renderAndType('error_name')
    expect(await screen.findByText(/Unexpected error\.\s+Please notify support@openbeta\.io/)).toBeInTheDocument()
    errorSpy.mockRestore()
  })

  it('reports rejected availability requests as unexpected errors', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    mockDoesUsernameExist.mockRejectedValueOnce(new Error('network failure'))
    await renderAndType('failed_name')
    expect(await screen.findByText(/Unexpected error\.\s+Please notify support@openbeta\.io/)).toBeInTheDocument()
    expect(errorSpy).toHaveBeenCalledWith('Error checking username availability:', expect.any(Error))
    errorSpy.mockRestore()
  })

  it('clears errors and shows available feedback for free usernames', async () => {
    mockDoesUsernameExist.mockResolvedValue(false)
    await renderAndType('free_name')
    expect(await screen.findByText('Username is available')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
    expect(mockDoesUsernameExist).toHaveBeenCalledWith('free_name')
  })
})
