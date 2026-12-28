import { english } from '@/tests/translator'
import { screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import { useSession, signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-toastify'
import { usernameRules, UsernameChangeForm } from '../UsernameChangeForm'

const mockGetUsernameById = jest.fn()
const mockUpdateUsername = jest.fn()
const mockDoesUsernameExist = jest.fn()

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
  default: () => ({
    getUsernameById: mockGetUsernameById,
    updateUsername: mockUpdateUsername,
    doesUsernameExist: mockDoesUsernameExist
  })
}))

jest.mock('../../../ui/Tooltip', () => ({
  __esModule: true,
  default: ({ children }: any) => <span>{children}</span>
}))

const mockedUseSession = useSession as jest.Mock
const mockedSignIn = signIn as jest.Mock
const mockedPush = jest.fn()
const mockedUseRouter = useRouter as jest.Mock
const mockedToast = toast as unknown as { info: jest.Mock, error: jest.Mock }

const sessionData = {
  accessToken: 'token-123',
  user: {
    metadata: { uuid: 'user-1' },
    email: 'user@example.com',
    image: 'https://cdn.example.com/avatar.jpg'
  }
}

describe('UsernameChangeForm', () => {
  let consoleErrorSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    mockedPush.mockReset()
    mockedUseRouter.mockReturnValue({ push: mockedPush })
    mockedSignIn.mockResolvedValue(undefined)
    mockedUseSession.mockReturnValue({ status: 'authenticated', data: sessionData })
    mockGetUsernameById.mockResolvedValue({
      userUuid: 'user-1',
      username: 'old_name',
      lastUpdated: new Date('2026-01-01T12:00:00Z')
    })
    mockUpdateUsername.mockResolvedValue(true)
    mockDoesUsernameExist.mockResolvedValue(false)
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  describe('usernameRules', () => {
    const rules = usernameRules(english).validate as {
      formatCheck: (value: string) => string | undefined
    }
    const validate = (value: string): string | undefined => rules.formatCheck(value)

    it('allows valid usernames including letters, numbers and separators', () => {
      expect(validate('')).toBeUndefined()
      expect(validate('climber_1')).toBeUndefined()
      expect(validate('cool.bean-2023')).toBeUndefined()
    })

    it('rejects invalid formats and reserved words', () => {
      expect(validate('has space')).toBe('Use only letters and numbers')
      expect(validate('trailing_')).toBe('Must end with a letter or number')
      expect(validate('_leading')).toBe('Must start with a letter or number')
      expect(validate('double--sep')).toBe('Use only 1 consecutive separator')
      expect(validate('openbeta')).toBe('Reserved keywords detected.  Please pick a different username.')
      expect(validate('invalid!chars')).toBe('Invalid format')
    })
  })

  it('loads an existing username and shows change form state', async () => {
    render(<UsernameChangeForm />)

    expect(screen.getByRole('heading', { name: 'Change username' })).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'New username' })).toHaveValue('old_name')
    })
    expect(screen.getByText('Current username')).toBeInTheDocument()
    expect(screen.getByText('old_name')).toBeInTheDocument()
    expect(mockGetUsernameById).toHaveBeenCalledWith({ userUuid: 'user-1' })
  })

  it('shows new user state when no username exists', async () => {
    mockGetUsernameById.mockResolvedValue(null)
    render(<UsernameChangeForm />)

    expect(await screen.findByRole('heading', { name: 'Create a username' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'New username' })).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  })

  it('saves an existing username and navigates to the profile', async () => {
    const user = userEvent.setup()
    render(<UsernameChangeForm />)
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'New username' })).toHaveValue('old_name')
    })

    const input = screen.getByRole('textbox', { name: 'New username' })
    await user.clear(input)
    await user.type(input, 'new_name_2')
    const save = screen.getByRole('button', { name: 'Save changes' })
    await waitFor(() => expect(save).toBeEnabled())
    await user.click(save)

    await waitFor(() => {
      expect(mockUpdateUsername).toHaveBeenCalledWith({
        userUuid: 'user-1',
        username: 'new_name_2'
      })
    })
    expect(mockedToast.info).toHaveBeenCalledWith('Username updated')
    expect(mockedPush).toHaveBeenCalledWith('/u/new_name_2')
  })

  it('includes email and avatar when creating a new username', async () => {
    const user = userEvent.setup()
    mockGetUsernameById.mockResolvedValue(null)
    render(<UsernameChangeForm />)
    await screen.findByRole('heading', { name: 'Create a username' })

    await user.type(screen.getByRole('textbox', { name: 'New username' }), 'fresh_name')
    const save = screen.getByRole('button', { name: 'Save changes' })
    await waitFor(() => expect(save).toBeEnabled())
    await user.click(save)

    await waitFor(() => {
      expect(mockUpdateUsername).toHaveBeenCalledWith({
        userUuid: 'user-1',
        username: 'fresh_name',
        email: 'user@example.com',
        avatar: 'https://cdn.example.com/avatar.jpg'
      })
    })
    expect(mockedPush).toHaveBeenCalledWith('/u/fresh_name')
  })

  it('reports submission failures and logs the error', async () => {
    const user = userEvent.setup()
    mockGetUsernameById.mockResolvedValue(null)
    mockUpdateUsername.mockRejectedValue(new Error('save failed'))
    render(<UsernameChangeForm />)
    await screen.findByRole('heading', { name: 'Create a username' })

    await user.type(screen.getByRole('textbox', { name: 'New username' }), 'fresh_name')
    const save = screen.getByRole('button', { name: 'Save changes' })
    await waitFor(() => expect(save).toBeEnabled())
    await user.click(save)

    await waitFor(() => {
      expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error. Please try again.')
    })
    expect(mockedPush).not.toHaveBeenCalled()
    expect(consoleErrorSpy).toHaveBeenCalled()
  })

  it('reports username lookup failures', async () => {
    mockGetUsernameById.mockRejectedValue(new Error('lookup failed'))
    render(<UsernameChangeForm />)

    await waitFor(() => {
      expect(mockedToast.error).toHaveBeenCalledWith('Failed to load username. Please refresh the page.')
    })
    expect(consoleErrorSpy).toHaveBeenCalled()
  })

  it('redirects unauthenticated users to sign in', async () => {
    mockedUseSession.mockReturnValue({ status: 'unauthenticated', data: null })
    mockedSignIn.mockRejectedValue(new Error('sign in failed'))
    render(<UsernameChangeForm />)

    await waitFor(() => {
      expect(mockedSignIn).toHaveBeenCalledWith('auth0')
      expect(mockedToast.error).toHaveBeenCalledWith('Sign in failed. Please try again.')
    })
    expect(consoleErrorSpy).toHaveBeenCalled()
  })
})
