import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import { useQuery } from '@apollo/client'
import { useSession, signIn } from 'next-auth/react'
import { toast } from 'react-toastify'
import { orgsToCsv, saveAsCSVFile } from '../../../js/utils/csv'
import { graphqlClient } from '../../../js/graphql/Client'
import { UserRole } from '../../../js/types'
import Organizations from '../Organizations'

jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signIn: jest.fn()
}))

jest.mock('@apollo/client', () => ({
  useQuery: jest.fn()
}))

jest.mock('../../../js/graphql/Client', () => ({
  graphqlClient: { mocked: true }
}))

jest.mock('../../../js/graphql/gql/organization', () => ({
  QUERY_ORGANIZATIONS: 'QUERY_ORGANIZATIONS'
}))

jest.mock('../../../js/utils/csv', () => ({
  orgsToCsv: jest.fn(() => 'csv-data'),
  saveAsCSVFile: jest.fn()
}))

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() }
}))

jest.mock('../CreateUpdateModal', () => ({
  __esModule: true,
  default: ({ isOpen, contentContainer }: any) =>
    isOpen === true ? <div data-testid='modal'>{contentContainer}</div> : null
}))

jest.mock('../OrganizationForm', () => ({
  __esModule: true,
  default: ({ existingOrg }: any) =>
    <div data-testid='org-form' data-org={existingOrg?.orgId ?? 'new'} />
}))

const mockedUseSession = useSession as jest.Mock
const mockedSignIn = signIn as jest.Mock
const mockedUseQuery = useQuery as jest.Mock
const mockedToast = toast as unknown as { error: jest.Mock }
const mockedOrgsToCsv = orgsToCsv as jest.Mock
const mockedSaveAsCSVFile = saveAsCSVFile as jest.Mock

const org = {
  orgId: 'org-1',
  orgType: 'LOCAL_CLIMBING_ORGANIZATION',
  displayName: 'Acme Climbers',
  content: { email: 'acme@example.com' },
  createdAt: new Date('2026-01-01T12:00:00Z'),
  updatedAt: new Date('2026-02-01T12:00:00Z')
}

describe('Organizations dashboard', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedSignIn.mockResolvedValue(undefined)
    mockedUseQuery.mockReturnValue({
      loading: false,
      data: { organizations: [org] },
      error: null
    })
  })

  it('redirects unauthenticated users to sign in', () => {
    mockedUseSession.mockReturnValue({ status: 'unauthenticated' })

    render(<Organizations />)

    expect(screen.getByText("You're not authorized to view this page.")).toBeInTheDocument()
    expect(mockedSignIn).toHaveBeenCalledWith('auth0', { callbackUrl: '/basecamp/organizations' })
  })

  it('does not redirect while the session is loading', () => {
    mockedUseSession.mockReturnValue({ status: 'loading' })

    render(<Organizations />)

    expect(screen.getByText("You're not authorized to view this page.")).toBeInTheDocument()
    expect(mockedSignIn).not.toHaveBeenCalled()
  })

  it('blocks authenticated non-admin users', () => {
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { user: { metadata: { roles: [UserRole.EDITOR] } } }
    })

    render(<Organizations />)

    expect(screen.getByText("You're not authorized to view this page.")).toBeInTheDocument()
    expect(mockedSignIn).not.toHaveBeenCalled()
    expect(mockedUseQuery).not.toHaveBeenCalled()
  })

  it('renders the organization table and supports create, edit, download and search', async () => {
    const user = userEvent.setup()
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { user: { metadata: { roles: [UserRole.USER_ADMIN] } } }
    })

    const { container } = render(<Organizations />)

    expect(screen.getByRole('heading', { name: 'Organizations' })).toBeInTheDocument()
    expect(screen.getByText('1 account')).toBeInTheDocument()
    expect(screen.getByText('Acme Climbers')).toBeInTheDocument()
    expect(screen.getByText('org-1')).toBeInTheDocument()
    expect(screen.getByText('acme@example.com')).toBeInTheDocument()
    expect(mockedUseQuery).toHaveBeenCalledWith('QUERY_ORGANIZATIONS', {
      variables: { sort: { updatedAt: -1 }, limit: 20 },
      client: graphqlClient
    })

    await user.click(screen.getByRole('button', { name: /Create/i }))
    expect(screen.getByTestId('org-form')).toHaveAttribute('data-org', 'new')

    const orgRow = screen.getByRole('row', { name: /Acme Climbers/ })
    await user.click(within(orgRow).getByRole('button'))
    expect(screen.getByTestId('org-form')).toHaveAttribute('data-org', 'org-1')

    await user.click(screen.getByRole('button', { name: 'Download' }))
    expect(mockedOrgsToCsv).toHaveBeenCalledWith([org])
    expect(mockedSaveAsCSVFile).toHaveBeenCalledWith('csv-data', 'openbeta_organizations.csv')

    const searchInput = screen.getByPlaceholderText('Search by display name')
    fireEvent.change(searchInput, { target: { value: 'Acme' } })
    const form = searchInput.closest('form') as HTMLFormElement
    fireEvent.submit(form)

    await waitFor(() => {
      expect(mockedUseQuery).toHaveBeenLastCalledWith('QUERY_ORGANIZATIONS', {
        variables: {
          sort: { updatedAt: -1 },
          limit: 20,
          filter: { displayName: { match: 'Acme', exactMatch: false } }
        },
        client: graphqlClient
      })
    })
    expect(container.querySelector('table')).toBeInTheDocument()
  })

  it('renders loading and error states', () => {
    mockedUseSession.mockReturnValue({
      status: 'authenticated',
      data: { user: { metadata: { roles: [UserRole.USER_ADMIN] } } }
    })
    mockedUseQuery.mockReturnValue({ loading: true, data: undefined, error: undefined })
    const { rerender } = render(<Organizations />)
    expect(screen.getByText('Loading...')).toBeInTheDocument()

    mockedUseQuery.mockReturnValue({
      loading: false,
      data: undefined,
      error: { message: 'query failed' }
    })
    rerender(<Organizations />)
    expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error query failed')
    expect(screen.getByText('0 accounts')).toBeInTheDocument()
  })
})
