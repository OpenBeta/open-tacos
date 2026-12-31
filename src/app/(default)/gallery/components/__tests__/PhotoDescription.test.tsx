import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useSession } from 'next-auth/react'
import usePermissions from '../../../../../js/hooks/auth/usePermissions'
import useMediaCmd from '../../../../../js/hooks/useMediaCmd'
import { MediaFormat, type MediaWithTags } from '../../../../../js/types'
import { UserRole } from '../../../../../js/types/User'
import PhotoDescription from '../PhotoDescription'

jest.mock('next-auth/react', () => ({
  useSession: jest.fn()
}))

jest.mock('../../../../../js/hooks/auth/usePermissions', () => ({
  __esModule: true,
  default: jest.fn()
}))

jest.mock('../../../../../js/hooks/useMediaCmd', () => ({
  __esModule: true,
  default: jest.fn()
}))

const mockedUseSession = useSession as jest.Mock
const mockedUsePermissions = usePermissions as jest.Mock
const mockedUseMediaCmd = useMediaCmd as jest.Mock

const mockUpdateMediaObjectCmd = jest.fn()

const basePhoto: MediaWithTags = {
  id: 'media-1',
  username: 'jane',
  user: { userUuid: 'user-1' },
  mediaUrl: '/p/photo.jpg',
  width: 100,
  height: 100,
  format: MediaFormat.jpg,
  size: 1000,
  uploadTime: new Date('2026-01-01T00:00:00Z'),
  description: 'South face of the crag',
  entityTags: []
}

const setSession = ({
  accessToken = 'token-1',
  roles = []
}: {
  accessToken?: string
  roles?: UserRole[]
} = {}): void => {
  mockedUseSession.mockReturnValue({
    data: {
      accessToken,
      user: { metadata: { roles } }
    }
  })
}

describe('<PhotoDescription />', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedUsePermissions.mockReturnValue({ isAuthorized: false, isAuthenticated: false })
    mockedUseMediaCmd.mockReturnValue({ updateMediaObjectCmd: mockUpdateMediaObjectCmd })
    setSession()
  })

  it('shows the description to any viewer without edit controls', () => {
    render(<PhotoDescription photo={basePhoto} />)

    expect(screen.getByText('Description')).toBeInTheDocument()
    expect(screen.getByText('South face of the crag')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /add description/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /photo description/i })).not.toBeInTheDocument()
  })

  it('renders nothing when there is no description and the viewer cannot edit', () => {
    const { container } = render(<PhotoDescription photo={{ ...basePhoto, description: null }} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('lets the owner add a description', async () => {
    const user = userEvent.setup()
    mockedUsePermissions.mockReturnValue({ isAuthorized: true, isAuthenticated: true })
    mockUpdateMediaObjectCmd.mockResolvedValue({
      ...basePhoto,
      description: 'New description'
    })

    render(<PhotoDescription photo={{ ...basePhoto, description: null }} />)

    await user.click(screen.getByRole('button', { name: /add description/i }))
    const textarea = screen.getByRole('textbox', { name: /photo description/i })
    await user.type(textarea, '  New description  ')
    await user.click(screen.getByRole('button', { name: /^save$/i }))

    await waitFor(() => {
      expect(mockUpdateMediaObjectCmd).toHaveBeenCalledWith(
        { mediaId: 'media-1', description: 'New description' },
        'token-1'
      )
    })
    expect(await screen.findByText('New description')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /photo description/i })).not.toBeInTheDocument()
  })

  it('lets the owner edit an existing description', async () => {
    const user = userEvent.setup()
    mockedUsePermissions.mockReturnValue({ isAuthorized: true, isAuthenticated: true })
    mockUpdateMediaObjectCmd.mockResolvedValue({
      ...basePhoto,
      description: 'Updated text'
    })

    render(<PhotoDescription photo={basePhoto} />)

    await user.click(screen.getByRole('button', { name: /^edit$/i }))
    const textarea = screen.getByRole('textbox', { name: /photo description/i })
    expect(textarea).toHaveValue('South face of the crag')
    await user.clear(textarea)
    await user.type(textarea, 'Updated text')
    await user.click(screen.getByRole('button', { name: /^save$/i }))

    await waitFor(() => {
      expect(mockUpdateMediaObjectCmd).toHaveBeenCalledWith(
        { mediaId: 'media-1', description: 'Updated text' },
        'token-1'
      )
    })
    expect(await screen.findByText('Updated text')).toBeInTheDocument()
  })

  it('clears the description by sending null', async () => {
    const user = userEvent.setup()
    mockedUsePermissions.mockReturnValue({ isAuthorized: true, isAuthenticated: true })
    mockUpdateMediaObjectCmd.mockResolvedValue({ ...basePhoto, description: null })

    render(<PhotoDescription photo={basePhoto} />)

    await user.click(screen.getByRole('button', { name: /^edit$/i }))
    await user.clear(screen.getByRole('textbox', { name: /photo description/i }))
    await user.click(screen.getByRole('button', { name: /^save$/i }))

    await waitFor(() => {
      expect(mockUpdateMediaObjectCmd).toHaveBeenCalledWith(
        { mediaId: 'media-1', description: null },
        'token-1'
      )
    })
    expect(await screen.findByRole('button', { name: /add description/i })).toBeInTheDocument()
    expect(screen.queryByText('South face of the crag')).not.toBeInTheDocument()
  })

  it('does not call the API when the description is unchanged', async () => {
    const user = userEvent.setup()
    mockedUsePermissions.mockReturnValue({ isAuthorized: true, isAuthenticated: true })

    render(<PhotoDescription photo={basePhoto} />)

    await user.click(screen.getByRole('button', { name: /^edit$/i }))
    await user.click(screen.getByRole('button', { name: /^save$/i }))

    expect(mockUpdateMediaObjectCmd).not.toHaveBeenCalled()
    expect(screen.getByText('South face of the crag')).toBeInTheDocument()
  })

  it('discards changes on cancel', async () => {
    const user = userEvent.setup()
    mockedUsePermissions.mockReturnValue({ isAuthorized: true, isAuthenticated: true })

    render(<PhotoDescription photo={basePhoto} />)

    await user.click(screen.getByRole('button', { name: /^edit$/i }))
    await user.type(screen.getByRole('textbox', { name: /photo description/i }), ' changed')
    await user.click(screen.getByRole('button', { name: /^cancel$/i }))

    expect(mockUpdateMediaObjectCmd).not.toHaveBeenCalled()
    expect(screen.getByText('South face of the crag')).toBeInTheDocument()
  })

  it('stays in edit mode when the update fails', async () => {
    const user = userEvent.setup()
    mockedUsePermissions.mockReturnValue({ isAuthorized: true, isAuthenticated: true })
    mockUpdateMediaObjectCmd.mockResolvedValue(null)

    render(<PhotoDescription photo={basePhoto} />)

    await user.click(screen.getByRole('button', { name: /^edit$/i }))
    const textarea = screen.getByRole('textbox', { name: /photo description/i })
    await user.clear(textarea)
    await user.type(textarea, 'Will fail')
    await user.click(screen.getByRole('button', { name: /^save$/i }))

    await waitFor(() => {
      expect(mockUpdateMediaObjectCmd).toHaveBeenCalled()
    })
    expect(screen.getByRole('textbox', { name: /photo description/i })).toBeInTheDocument()
    expect(screen.getByDisplayValue('Will fail')).toBeInTheDocument()
  })

  it('lets a user admin edit a photo they do not own', () => {
    setSession({ roles: [UserRole.USER_ADMIN] })

    render(<PhotoDescription photo={basePhoto} />)

    expect(screen.getByRole('button', { name: /^edit$/i })).toBeInTheDocument()
  })
})
