import { screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import { useMutation } from '@apollo/client'
import { useSession } from 'next-auth/react'
import { toast } from 'react-toastify'
import { OrgType, OrganizationType } from '../../../js/types'
import OrganizationForm from '../OrganizationForm'

jest.mock('@apollo/client', () => ({
  useMutation: jest.fn()
}))

jest.mock('next-auth/react', () => ({
  useSession: jest.fn()
}))

jest.mock('../../../js/graphql/Client', () => ({
  graphqlClient: { mocked: true }
}))

jest.mock('../../../js/graphql/gql/organization', () => ({
  QUERY_ORGANIZATIONS: 'QUERY_ORGANIZATIONS',
  MUTATION_ADD_ORGANIZATION: 'MUTATION_ADD_ORGANIZATION',
  MUTATION_UPDATE_ORGANIZATION: 'MUTATION_UPDATE_ORGANIZATION'
}))

jest.mock('react-toastify', () => ({
  toast: { error: jest.fn() }
}))

const mockedUseMutation = useMutation as jest.Mock
const mockedUseSession = useSession as jest.Mock
const mockedToast = toast as unknown as { error: jest.Mock }

const VALID_UUID = '49017dad-7baf-5fde-8078-f3a4b1230bbb'

const existingOrg = {
  orgId: 'org-1',
  orgType: OrgType.LOCAL_CLIMBING_ORGANIZATION,
  displayName: 'Old Org',
  associatedAreaIds: [VALID_UUID],
  excludedAreaIds: [],
  content: {
    description: 'Old description',
    website: 'https://old.example.com',
    email: 'old@example.com',
    instagramLink: '',
    facebookLink: '',
    donationLink: '',
    hardwareReportLink: ''
  }
} as unknown as OrganizationType

describe('OrganizationForm', () => {
  let addOrganization: jest.Mock
  let updateOrganization: jest.Mock
  let mutationCallCount: number

  beforeEach(() => {
    jest.clearAllMocks()
    addOrganization = jest.fn()
    updateOrganization = jest.fn()
    mutationCallCount = 0
    mockedUseMutation.mockImplementation(() => {
      mutationCallCount += 1
      return mutationCallCount % 2 === 1 ? [addOrganization] : [updateOrganization]
    })
    mockedUseSession.mockReturnValue({ data: { accessToken: 'token-123' } })
  })

  it('creates a new organization with dirty fields and auth context', async () => {
    const user = userEvent.setup()
    const onClose = jest.fn()
    addOrganization.mockResolvedValue({ data: { addOrganization: { orgId: 'new-org' } } })

    render(<OrganizationForm existingOrg={null} onClose={onClose} />)

    expect(screen.getByText('Organization Editor')).toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'Display Name:' }), 'New Org')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(addOrganization).toHaveBeenCalledWith({
        variables: {
          input: {
            orgType: OrgType.LOCAL_CLIMBING_ORGANIZATION,
            displayName: 'New Org'
          }
        },
        context: {
          headers: {
            authorization: 'Bearer token-123'
          }
        }
      })
    })
    expect(updateOrganization).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('validates that the display name is required', async () => {
    const user = userEvent.setup()

    render(<OrganizationForm existingOrg={null} onClose={jest.fn()} />)
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('A display name is required.')).toBeInTheDocument()
    expect(addOrganization).not.toHaveBeenCalled()
  })

  it('updates an existing organization with only dirty fields', async () => {
    const user = userEvent.setup()
    const onClose = jest.fn()
    updateOrganization.mockResolvedValue({ data: { updateOrganization: { orgId: 'org-1' } } })

    render(<OrganizationForm existingOrg={existingOrg} onClose={onClose} />)

    expect(screen.getByText('org-1')).toBeInTheDocument()
    const description = screen.getByRole('textbox', { name: 'Description:' })
    await user.clear(description)
    await user.type(description, 'New description')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(updateOrganization).toHaveBeenCalledWith({
        variables: {
          input: {
            orgId: 'org-1',
            description: 'New description'
          }
        },
        context: {
          headers: {
            authorization: 'Bearer token-123'
          }
        }
      })
    })
    expect(addOrganization).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('shows a toast and does not close when AddOrganization returns GraphQL errors', async () => {
    const user = userEvent.setup()
    const onClose = jest.fn()
    addOrganization.mockResolvedValue({ errors: [{ message: 'create failed' }] })

    render(<OrganizationForm existingOrg={null} onClose={onClose} />)
    await user.type(screen.getByRole('textbox', { name: 'Display Name:' }), 'New Org')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error: create failed')
    })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('shows a toast and does not close when the mutation throws', async () => {
    const user = userEvent.setup()
    const onClose = jest.fn()
    addOrganization.mockRejectedValue(new Error('network down'))

    render(<OrganizationForm existingOrg={null} onClose={onClose} />)
    await user.type(screen.getByRole('textbox', { name: 'Display Name:' }), 'New Org')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(mockedToast.error).toHaveBeenCalledWith('Unexpected error: network down')
    })
    expect(onClose).not.toHaveBeenCalled()
  })
})
