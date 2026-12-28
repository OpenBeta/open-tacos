import { screen, waitFor, within } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import axios from 'axios'
import { useSession, signIn } from 'next-auth/react'
import useSWR from 'swr'
import { usersToCsv, saveAsCSVFile } from '../../../js/utils/csv'
import Users from '../Users'

jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signIn: jest.fn()
}))

jest.mock('swr', () => ({
  __esModule: true,
  default: jest.fn()
}))

jest.mock('axios', () => ({
  __esModule: true,
  default: {
    get: jest.fn().mockResolvedValue({ data: {} })
  }
}))

jest.mock('../../../js/utils/csv', () => ({
  usersToCsv: jest.fn(() => 'csv-data'),
  saveAsCSVFile: jest.fn()
}))

jest.mock('../../../js/configs/clientConfig', () => ({
  CLIENT_CONFIG: { CDN_BASE_URL: 'https://cdn.example.com' }
}))

jest.mock('../CreateUpdateModal', () => ({
  __esModule: true,
  default: ({ isOpen, contentContainer }: any) =>
    isOpen === true ? <div data-testid='modal'>{contentContainer}</div> : null
}))

jest.mock('../UserForm', () => ({
  __esModule: true,
  default: ({ user }: any) => <div data-testid='user-form' data-user={user.user_id} />
}))

const mockedUseSession = useSession as jest.Mock
const mockedSignIn = signIn as jest.Mock
const mockedUseSWR = useSWR as jest.Mock
const mockedAxios = axios as unknown as { get: jest.Mock }
const mockedUsersToCsv = usersToCsv as jest.Mock
const mockedSaveAsCSVFile = saveAsCSVFile as jest.Mock

const usersPage = {
  users: [
    {
      user_id: 'auth0|1',
      email: 'climber@example.com',
      user_metadata: {
        nick: 'climber_1',
        uuid: '12345678-1234-1234-1234-123456789abc'
      },
      last_login: '2026-12-01T12:00:00Z',
      logins_count: 5,
      created_at: '2026-01-01T12:00:00Z'
    }
  ],
  total: 1,
  limit: 10
}

const passwordlessPage = {
  users: [
    {
      user_id: 'auth0|2',
      email: 'passwordless@example.com',
      user_metadata: {
        uuid: '87654321-4321-4321-4321-cba987654321'
      },
      logins_count: 2,
      created_at: '2026-02-01T12:00:00Z'
    }
  ],
  total: 1,
  limit: 10
}

describe('Users dashboard', () => {
  const mutate = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    mockedSignIn.mockResolvedValue(undefined)
    mockedUseSWR.mockImplementation((key: string) => {
      if (key.includes('type=email')) {
        return { data: passwordlessPage, isLoading: false, error: null, mutate }
      }
      return { data: usersPage, isLoading: false, error: null, mutate }
    })
  })

  it('redirects unauthenticated users and blocks non-admins', () => {
    mockedUseSession.mockReturnValue({ status: 'unauthenticated' })
    const { rerender } = render(<Users />)
    expect(screen.getByText("You're not authorized to view this page.")).toBeInTheDocument()
    expect(mockedSignIn).toHaveBeenCalledWith('auth0', { callbackUrl: '/basecamp/users' })

    mockedSignIn.mockClear()
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { user: { metadata: { roles: ['editor'] } } }
    })
    rerender(<Users />)
    expect(screen.getByText("You're not authorized to view this page.")).toBeInTheDocument()
    expect(mockedSignIn).not.toHaveBeenCalled()
  })

  it('renders Spanish account counts and keeps user links localized', () => {
    mockedUseSession.mockReturnValue({ status: 'authenticated', data: { user: { metadata: { roles: ['user_admin'] } } } })
    render(<Users />, 'es')
    expect(screen.getByRole('heading', { name: 'Usuarios' })).toBeInTheDocument()
    expect(screen.getByText('1 cuenta')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'climber_1' })).toHaveAttribute('href', '/es/u/climber_1')
  })

  it('renders admin user tables, opens edit modal, migrates passwordless user and downloads CSV', async () => {
    const user = userEvent.setup()
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { user: { metadata: { roles: ['user_admin'] } } }
    })

    render(<Users />)

    expect(screen.getByRole('heading', { name: 'Users' })).toBeInTheDocument()
    expect(screen.getByText('1 account')).toBeInTheDocument()
    expect(screen.getByText('climber@example.com')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'climber_1' })).toHaveAttribute('href', '/u/climber_1')
    expect(screen.getByText('89abc')).toHaveAttribute(
      'href',
      'https://cdn.example.com/u/12345678-1234-1234-1234-123456789abc'
    )
    expect(screen.getByText('Passwordless users: 1')).toBeInTheDocument()
    expect(screen.getByText('passwordless@example.com')).toBeInTheDocument()

    const row = screen.getByRole('row', { name: /climber@example.com/ })
    await user.click(within(row).getByRole('button'))
    expect(screen.getByTestId('user-form')).toHaveAttribute('data-user', 'auth0|1')

    await user.click(screen.getByRole('button', { name: 'migrate' }))
    expect(mockedAxios.get).toHaveBeenCalledWith('/api/basecamp/migrate?id=auth0|2')

    await user.click(screen.getByRole('button', { name: 'Download CSV' }))
    expect(mockedUsersToCsv).toHaveBeenCalledWith(usersPage.users)
    expect(mockedSaveAsCSVFile).toHaveBeenCalledWith('csv-data', 'openbeta_user_p0.csv')
  })

  it('paginates user results', async () => {
    const user = userEvent.setup()
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { user: { metadata: { roles: ['user_admin'] } } }
    })
    const paged = { ...usersPage, total: 25, limit: 10 }
    mockedUseSWR.mockImplementation((key: string) => {
      if (key.includes('type=email')) {
        return { data: passwordlessPage, isLoading: false, error: null, mutate }
      }
      return { data: paged, isLoading: false, error: null, mutate }
    })

    render(<Users />)

    expect(screen.getByText('1 of 3')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'Next' })[0])

    await waitFor(() => {
      expect(mockedUseSWR.mock.calls.some(([key]) =>
        key === '/api/basecamp/users?page=1&email=&type=auth0'
      )).toBe(true)
    })
  })

  it('renders a loading state for the user table', () => {
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { user: { metadata: { roles: ['user_admin'] } } }
    })
    mockedUseSWR.mockImplementation((key: string) => {
      if (key.includes('type=email')) {
        return { data: passwordlessPage, isLoading: false, error: null, mutate }
      }
      return { data: undefined, isLoading: true, error: null, mutate }
    })

    render(<Users />)

    expect(screen.getByText('Loading...')).toBeInTheDocument()
  })
})
