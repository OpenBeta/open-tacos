import { screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import useSWR from 'swr'
import UserForm from '../UserForm'

jest.mock('swr', () => ({
  __esModule: true,
  default: jest.fn()
}))

const mockedUseSWR = useSWR as jest.Mock
const user = { user_id: 'auth0|1', email: 'climber@example.com', user_metadata: {} } as any

describe('UserForm roles error rendering regression (#1512)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders a string error message instead of an Error object', () => {
    mockedUseSWR.mockReturnValue({
      data: undefined,
      error: new Error('roles service unavailable'),
      mutate: jest.fn()
    })
    render(<UserForm user={user} onClose={jest.fn()} />)
    expect(screen.getByText('roles service unavailable')).toBeInTheDocument()
  })

  it('renders a fallback string for non-Error failures', () => {
    mockedUseSWR.mockReturnValue({
      data: undefined,
      error: 'network failure',
      mutate: jest.fn()
    })
    render(<UserForm user={user} onClose={jest.fn()} />)
    expect(screen.getByText('Failed to load user roles. Please try again.')).toBeInTheDocument()
  })
})
