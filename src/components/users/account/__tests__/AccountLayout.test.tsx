import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { fireEvent, screen } from '@testing-library/react'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { AccountLayout } from '../AccountLayout'

jest.mock('../../../../js/graphql/Client')
jest.mock('next/navigation', () => ({
  usePathname: jest.fn()
}))

jest.mock('next-auth/react', () => ({
  useSession: jest.fn(() => ({ data: null })),
  signOut: jest.fn().mockResolvedValue(undefined)
}))

const mockedUsePathname = usePathname as jest.Mock
const mockedSignOut = signOut as jest.Mock

describe('AccountLayout and NavBar', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders the account nav with the active page highlighted and the supplied form', () => {
    mockedUsePathname.mockReturnValue('/account/edit-profile')

    render(<AccountLayout form={<div>Account Form Content</div>} />)

    expect(screen.getByText('Account Form Content')).toBeInTheDocument()
    expect(screen.getByText('ACCOUNT SETTINGS')).toBeInTheDocument()
    const profileLink = screen.getByRole('link', { name: 'Profile' })
    const usernameLink = screen.getByRole('link', { name: 'Username' })
    expect(profileLink).toHaveAttribute('href', '/account/edit-profile')
    expect(profileLink).toHaveClass('bg-base-100')
    expect(usernameLink).toHaveAttribute('href', '/account/change-username')
    expect(usernameLink).toHaveClass('hover:bg-base-100/40')
    expect(screen.getByRole('link', { name: /Go to your public profile/i }))
      .toHaveAttribute('href', '/api/user/me')
  })

  it('highlights the username page when active', () => {
    mockedUsePathname.mockReturnValue('/es/account/change-username')

    render(<AccountLayout form={<div />} />, 'es')

    expect(screen.getByRole('link', { name: 'Nombre de usuario' })).toHaveAttribute('href', '/es/account/change-username')
    expect(screen.getByRole('link', { name: 'Nombre de usuario' })).toHaveClass('bg-base-100')
    expect(screen.getByRole('link', { name: 'Perfil' })).toHaveClass('hover:bg-base-100/40')
  })

  it('signs out through the auth logout callback on logout click', () => {
    mockedUsePathname.mockReturnValue('/account/edit-profile')

    render(<AccountLayout form={<div />} />)
    fireEvent.click(screen.getByRole('link', { name: 'Logout' }))

    expect(mockedSignOut).toHaveBeenCalledWith({
      callbackUrl: `${window.origin}/api/auth/logout`
    })
  })
})
