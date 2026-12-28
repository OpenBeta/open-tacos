import { screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import { useSession, signIn } from 'next-auth/react'
import { toast } from 'react-toastify'
import { UpdateProfileForm } from '../UpdateProfileForm'

const mockGetProfile = jest.fn()
const mockUpdateProfile = jest.fn()
const mockGalleryState = {
  setAvatarUrl: jest.fn(),
  avatarUrl: ''
}

jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signIn: jest.fn()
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
    getUserPublicProfileByUuid: mockGetProfile,
    updatePublicProfileCmd: mockUpdateProfile
  })
}))

jest.mock('../../../media/BaseUploader', () => ({
  __esModule: true,
  BaseProfilePhotoUploader: ({ children }: any) =>
    <button type='button' aria-label='Edit photo'>{children}</button>
}))

jest.mock('../../PublicProfile', () => ({
  __esModule: true,
  ProfileImage: ({ avatar }: { avatar: string }) =>
    <img alt='profile-avatar' src={avatar} />
}))

jest.mock('../../../../js/stores/useUserGalleryStore', () => ({
  __esModule: true,
  useUserGalleryStore: (selector: (state: any) => any) => selector(mockGalleryState)
}))

const mockedUseSession = useSession as jest.Mock
const mockedSignIn = signIn as jest.Mock
const mockedToast = toast as unknown as { info: jest.Mock, error: jest.Mock }

const profile = {
  displayName: 'Old Name',
  bio: 'Old bio',
  website: 'https://old.example.com',
  avatar: 'https://cdn.example.com/avatar.jpg'
}

describe('UpdateProfileForm', () => {
  let consoleErrorSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    mockGetProfile.mockResolvedValue(profile)
    mockUpdateProfile.mockResolvedValue(true)
    mockGalleryState.setAvatarUrl.mockReset()
    mockGalleryState.avatarUrl = ''
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: {
        accessToken: 'token-123',
        user: {
          metadata: { uuid: 'user-uuid' }
        }
      }
    })
    mockedSignIn.mockResolvedValue(undefined)
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  it('loads the profile into the form and avatar state', async () => {
    mockGalleryState.avatarUrl = profile.avatar
    render(<UpdateProfileForm />)

    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Display name' })).toHaveValue('Old Name')
    })
    expect(screen.getByRole('textbox', { name: 'Short bio' })).toHaveValue('Old bio')
    expect(screen.getByRole('textbox', { name: 'Website' })).toHaveValue('https://old.example.com')
    expect(mockGetProfile).toHaveBeenCalledWith('user-uuid')
    expect(mockGalleryState.setAvatarUrl).toHaveBeenCalledWith(profile.avatar)
    expect(screen.getByRole('img', { name: 'profile-avatar' })).toHaveAttribute('src', profile.avatar)
    expect(screen.getByRole('button', { name: 'Edit photo' })).toBeInTheDocument()
  })

  it('validates website, display name and bio line limits', async () => {
    const user = userEvent.setup()
    mockGetProfile.mockResolvedValue(null)
    render(<UpdateProfileForm />)

    const website = screen.getByRole('textbox', { name: 'Website' })
    await user.type(website, 'not-a-url')
    expect(await screen.findByText('Please provide a valid web address.')).toBeInTheDocument()

    const displayName = screen.getByRole('textbox', { name: 'Display name' })
    await user.type(displayName, 'a'.repeat(31))
    expect(await screen.findByText("You can't enter more than 30 characters.")).toBeInTheDocument()

    const bio = screen.getByRole('textbox', { name: 'Short bio' })
    await user.type(bio, 'one{enter}two{enter}three{enter}four')
    expect(await screen.findByText("You can't enter more than 3 lines")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  })

  it('submits changed profile fields and shows a success toast', async () => {
    const user = userEvent.setup()
    render(<UpdateProfileForm />)
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Display name' })).toHaveValue('Old Name')
    })

    const displayName = screen.getByRole('textbox', { name: 'Display name' })
    await user.clear(displayName)
    await user.type(displayName, 'New Name')
    const save = screen.getByRole('button', { name: 'Save changes' })
    await waitFor(() => expect(save).toBeEnabled())

    await user.click(save)

    await waitFor(() => {
      expect(mockUpdateProfile).toHaveBeenCalledWith({
        userUuid: 'user-uuid',
        displayName: 'New Name',
        bio: 'Old bio',
        website: 'https://old.example.com'
      })
    })
    expect(mockedToast.info).toHaveBeenCalledWith('Profile updated')
  })

  it('shows an error toast when the profile update returns false', async () => {
    const user = userEvent.setup()
    mockUpdateProfile.mockResolvedValue(false)
    render(<UpdateProfileForm />)
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Display name' })).toHaveValue('Old Name')
    })

    await user.type(screen.getByRole('textbox', { name: 'Display name' }), '!')
    const save = screen.getByRole('button', { name: 'Save changes' })
    await waitFor(() => expect(save).toBeEnabled())
    await user.click(save)

    await waitFor(() => {
      expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error. Please try again.')
    })
  })

  it('shows a toast when loading the profile fails', async () => {
    mockGetProfile.mockRejectedValue(new Error('profile load failed'))
    render(<UpdateProfileForm />)

    await waitFor(() => {
      expect(mockedToast.error).toHaveBeenCalledWith('Failed to load profile. Please refresh the page.')
    })
    expect(consoleErrorSpy).toHaveBeenCalled()
  })

  it('redirects unauthenticated users and shows a toast if sign-in fails', async () => {
    mockedUseSession.mockReturnValue({ status: 'unauthenticated', data: null })
    mockedSignIn.mockRejectedValue(new Error('sign in failed'))
    render(<UpdateProfileForm />)

    await waitFor(() => {
      expect(mockedSignIn).toHaveBeenCalledWith('auth0')
      expect(mockedToast.error).toHaveBeenCalledWith('Sign in failed. Please try again.')
    })
    expect(consoleErrorSpy).toHaveBeenCalled()
  })

  it('prevents leaving the page when the form is dirty', async () => {
    const user = userEvent.setup()
    render(<UpdateProfileForm />)
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Display name' })).toHaveValue('Old Name')
    })

    const beforeClean = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(beforeClean)
    expect(beforeClean.defaultPrevented).toBe(false)

    await user.type(screen.getByRole('textbox', { name: 'Display name' }), '!')
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
    })
    const beforeDirty = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(beforeDirty)
    expect(beforeDirty.defaultPrevented).toBe(true)
  })
})
