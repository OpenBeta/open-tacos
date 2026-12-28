import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { act, fireEvent, screen, within } from '@testing-library/react'
import { signIn, signOut, useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import MobileAppBar, { AuthenticatedNav, AuthenticatedNav13, LoginButton, More } from '../MobileAppBar'
import DesktopAppBar from '../DesktopAppBar'
import ProfileNavButton from '../ProfileNavButton'
import AuthenticatedProfileNavButton from '../AuthenticatedProfileNavButton'
import { DesktopHeader, LoginButton as DesktopLoginButton, SignupButton } from '../../app/[locale]/(default)/components/DesktopHeader'
import { MobileHeader } from '../../app/[locale]/(default)/components/MobileHeader'
import Header, { Logo, LogoSize, MobileLink } from '../../app/[locale]/(default)/header'
import SeoTags from '../SeoTags'
import { SharePageURLButton } from '../../app/[locale]/(default)/components/SharePageURLButton'

jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signIn: jest.fn(),
  signOut: jest.fn()
}))
jest.mock('../../js/graphql/Client')
jest.mock('next/navigation', () => ({
  useRouter: jest.fn()
}))
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ src, alt, priority, unoptimized, fill, ...rest }: any) => (
    <img src={typeof src === 'string' ? src : src?.src} alt={alt} {...rest} />
  )
}))
jest.mock('next/head', () => ({
  __esModule: true,
  default: ({ children }: any) => <div data-testid='next-head'>{children}</div>
}))
jest.mock('next/link', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const Link = React.forwardRef(({ href, children, legacyBehavior, passHref, prefetch, replace, scroll, shallow, locale, ...rest }: any, ref) =>
    React.createElement('a', { href, ref, ...rest }, children))
  return { __esModule: true, default: Link }
})
jest.mock('swr/immutable', () => ({
  __esModule: true,
  default: () => ({ data: { stargazers_count: 1234 } })
}))
jest.mock('@headlessui/react', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const Popover = ({ children }: any): any => React.createElement('div', { 'data-testid': 'popover' }, children)
  Popover.Button = ({ children }: any): any => React.createElement('div', null, children)
  Popover.Panel = ({ children }: any): any => React.createElement('div', { 'data-testid': 'popover-panel' }, children)
  return { __esModule: true, Popover }
})
jest.mock('../../assets/brand/openbeta-logo.svg', () => ({
  __esModule: true,
  default: ({ className }: any) => <svg data-testid='openbeta-logo' className={className} />
}))
jest.mock('../../assets/brand/openbeta-logo-with-text.svg', () => ({
  __esModule: true,
  default: ({ className }: any) => <svg data-testid='openbeta-logo-text' className={className} />
}))
jest.mock('../../assets/icons/github.inline.svg', () => ({
  __esModule: true,
  default: () => <svg data-testid='github-icon' />
}))
jest.mock('../search/XSearch', () => ({
  __esModule: true,
  default: () => <div data-testid='x-search' />,
  XSearchMobile: () => <div data-testid='x-search-mobile' />,
  XSearchMinimal: () => <div data-testid='x-search-minimal' />
}))
jest.mock('../finder/filters/MobileFilterBar', () => ({
  __esModule: true,
  default: () => <div data-testid='mobile-filter-bar' />
}))
jest.mock('../finder/filters/DesktopFilterBar', () => ({
  __esModule: true,
  default: () => <div data-testid='desktop-filter-bar' />
}))
jest.mock('../ui/Tooltip', () => ({
  ControlledTooltip: ({ children, open }: any) => (
    <div data-testid='controlled-tooltip' data-open={String(open)}>{children}</div>
  )
}))
jest.mock('../ui/DropdownMenu', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    DropdownMenu: ({ children }: any) => React.createElement('div', { 'data-testid': 'dropdown-menu' }, children),
    DropdownTrigger: ({ children }: any) => React.createElement(React.Fragment, null, children),
    DropdownContent: ({ children }: any) => React.createElement('div', { 'data-testid': 'dropdown-content' }, children),
    DropdownSeparator: () => React.createElement('hr'),
    DropdownItem: ({ text, onSelect, icon, className }: any) =>
      React.createElement(
        'button',
        { type: 'button', 'data-testid': 'dropdown-item', onClick: onSelect },
        icon,
        typeof text === 'string' ? text : React.createElement('span', null, 'Dashboard Beta'),
        className
      )
  }
})

const mockedUseSession = useSession as jest.Mock
const mockedSignIn = signIn as jest.Mock
const mockedSignOut = signOut as jest.Mock
const mockedUseRouter = useRouter as jest.Mock
const mockPush = jest.fn()

function setSessionStatus (status: string): void {
  mockedUseSession.mockReturnValue({ status, data: status === 'authenticated' ? { user: { name: 'Alice' } } : null })
}

describe('app shell navigation', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    setSessionStatus('unauthenticated')
    mockedSignIn.mockResolvedValue(undefined)
    mockedSignOut.mockResolvedValue(undefined)
    mockedUseRouter.mockReturnValue({ push: mockPush, refresh: jest.fn() })
    sessionStorage.clear()
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: jest.fn().mockResolvedValue(undefined) },
      configurable: true
    })
  })

  it('renders MobileAppBar login and filter sections for guests', () => {
    render(<MobileAppBar isTablet={false} includeFilters />)
    expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument()
    expect(screen.getByTestId('x-search-mobile')).toBeInTheDocument()
    expect(screen.getByTestId('mobile-filter-bar')).toBeInTheDocument()
    expect(screen.getByTestId('x-search-mobile')).toBeInTheDocument()
  })

  it('renders MobileAppBar authenticated navigation and More menu handlers', () => {
    setSessionStatus('authenticated')
    const { rerender, container } = render(<MobileAppBar isTablet includeFilters={false} />)
    expect(screen.queryByRole('button', { name: 'Login' })).not.toBeInTheDocument()
    expect(container.querySelector('a[href="/api/user/me"]')).toBeInTheDocument()
    expect(screen.queryByTestId('mobile-filter-bar')).not.toBeInTheDocument()

    expect(screen.getByText('Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Account settings')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Logout'))
    expect(sessionStorage.getItem('editMode')).toBe('false')
    expect(mockedSignOut).toHaveBeenCalledWith({
      callbackUrl: `${window.origin}/api/auth/logout`
    })

    setSessionStatus('unauthenticated')
    rerender(<More />)
    fireEvent.click(screen.getByText('Login'))
    expect(mockedSignIn).toHaveBeenCalledWith('auth0')
  })

  it('renders helper nav components and login button handler', async () => {
    setSessionStatus('authenticated')
    const { container, unmount } = render(
      <>
        <AuthenticatedNav />
        <AuthenticatedNav13 />
      </>
    )
    expect(container.querySelectorAll('a[href="/api/user/me"]')).toHaveLength(2)
    unmount()

    setSessionStatus('unauthenticated')
    const second = render(<LoginButton />)
    fireEvent.click(within(second.container).getByRole('button', { name: 'Login' }))
    expect(mockedSignIn).toHaveBeenCalledWith('auth0', { callbackUrl: '/api/user/me' })
    second.unmount()

    setSessionStatus('authenticated')
    render(<More />)
    expect(screen.getByText('Account settings')).toBeInTheDocument()
  })

  it('renders DesktopAppBar nav lists and responds to session status', () => {
    const { rerender } = render(<DesktopAppBar />)
    expect(screen.getByTestId('desktop-filter-bar')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /About/ })).toHaveAttribute('href', '/about')
    expect(screen.getByRole('link', { name: /T-shirts/ })).toHaveAttribute(
      'href',
      'https://opencollective.com/openbeta/contribute/t-shirt-31745'
    )
    expect(screen.getByText(/Star \| 1234/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Login' }))
    expect(mockedSignIn).toHaveBeenCalledWith('auth0', { callbackUrl: '/api/user/me' })

    setSessionStatus('authenticated')
    rerender(<DesktopAppBar showFilterBar={false} />)
    expect(screen.queryByTestId('desktop-filter-bar')).not.toBeInTheDocument()
    expect(screen.getAllByText('Profile').length).toBeGreaterThan(0)
  })

  it('renders ProfileNavButton authenticated dropdown and mobile link', () => {
    const { container, rerender } = render(<ProfileNavButton />)
    expect(container).toBeEmptyDOMElement()

    setSessionStatus('authenticated')
    rerender(<ProfileNavButton isMobile />)
    expect(container.querySelector('a[href="/api/user/me"]')).toBeInTheDocument()

    rerender(<ProfileNavButton isMobile={false} />)
    const items = screen.getAllByTestId('dropdown-item')
    items.forEach(item => fireEvent.click(item))
    expect(mockPush).toHaveBeenCalledWith('/api/user/me')
    expect(mockPush).toHaveBeenCalledWith('/account/edit-profile')
    expect(mockPush).toHaveBeenCalledWith('/about')
    expect(mockPush).toHaveBeenCalledWith('https://docs.openbeta.io')
    expect(mockPush).toHaveBeenCalledWith('https://openbeta.io/blog')
    expect(mockPush).toHaveBeenCalledWith('https://opencollective.com/openbeta/contribute/t-shirt-31745')
    expect(mockPush).toHaveBeenCalledWith('https://github.com/OpenBeta/open-tacos')
    expect(mockPush).toHaveBeenCalledWith(process.env.NEXT_PUBLIC_DISCORD_INVITE ?? 'https://discord.gg/a6vuuTQxS8')
    expect(sessionStorage.getItem('editMode')).toBe('false')
    expect(mockedSignOut).toHaveBeenCalledWith({
      callbackUrl: `${window.origin}/api/auth/logout`
    })
  })

  it('renders AuthenticatedProfileNavButton mobile, desktop and unauthenticated states', () => {
    const { container, rerender } = render(<AuthenticatedProfileNavButton />)
    expect(screen.getByRole('button', { name: 'Login' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Login' }))
    expect(mockedSignIn).toHaveBeenCalledWith('auth0')

    setSessionStatus('loading')
    rerender(<AuthenticatedProfileNavButton />)
    expect(screen.getByRole('button', { name: 'Login' })).toBeDisabled()

    setSessionStatus('authenticated')
    rerender(<AuthenticatedProfileNavButton isMobile />)
    expect(container.querySelector('a[href="/api/user/me"]')).toBeInTheDocument()

    rerender(<AuthenticatedProfileNavButton isMobile={false} />)
    const items = screen.getAllByTestId('dropdown-item')
    items.forEach(item => fireEvent.click(item))
    expect(mockPush).toHaveBeenCalledWith('/api/user/me')
    expect(mockPush).toHaveBeenCalledWith('/partner-with-us')
    expect(mockPush).toHaveBeenCalledWith('https://community.openbeta.io/')
    expect(sessionStorage.getItem('editMode')).toBe('false')
    expect(mockedSignOut).toHaveBeenCalledWith({
      callbackUrl: `${window.origin}/api/auth/logout`
    })
  })

  it('renders DesktopHeader for loading, guest and authenticated states', () => {
    setSessionStatus('loading')
    const { rerender } = render(<DesktopHeader />)
    expect(screen.getByRole('button', { name: 'Please wait...' })).toBeDisabled()
    expect(screen.getByRole('link', { name: /Maps/ })).toHaveAttribute('href', '/maps')
    expect(screen.getByRole('link', { name: /Pulse/ })).toHaveAttribute('href', '/pulse')
    expect(screen.getByAltText('Get it on Google Play')).toBeInTheDocument()

    setSessionStatus('unauthenticated')
    rerender(<DesktopHeader />)
    fireEvent.click(screen.getByRole('button', { name: 'Login' }))
    expect(mockedSignIn).toHaveBeenCalledWith()
    fireEvent.click(screen.getByRole('button', { name: 'Sign up' }))
    expect(mockedSignIn).toHaveBeenCalledWith('auth0', undefined, { screen_hint: 'signup' })

    setSessionStatus('authenticated')
    rerender(<DesktopHeader />)
    expect(screen.getAllByText('Profile').length).toBeGreaterThan(0)

    rerender(<DesktopLoginButton />)
    fireEvent.click(screen.getByRole('button', { name: 'Login' }))
    rerender(<SignupButton />)
    fireEvent.click(screen.getByRole('button', { name: 'Sign up' }))
  })

  it('renders MobileHeader for guest and authenticated sessions', () => {
    const { rerender, container } = render(<MobileHeader />)
    expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Get it on Google Play/ })).toHaveAttribute(
      'href',
      'https://play.google.com/store/apps/details?id=io.openbeta'
    )

    setSessionStatus('authenticated')
    rerender(<MobileHeader />)
    expect(screen.queryByRole('button', { name: 'Login' })).not.toBeInTheDocument()
    expect(container.querySelector('a[href="/api/user/me"]')).toBeInTheDocument()
  })

  it('renders root Header, Logo, MobileLink and SeoTags', async () => {
    setSessionStatus('unauthenticated')
    const element = await Header()
    render(element)
    expect(screen.getAllByRole('button', { name: 'Login' }).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByRole('link', { name: /Maps/ })).toHaveAttribute('href', '/maps')

    const logoView = render(<Logo size={LogoSize.lg} withText />)
    expect(within(logoView.container).getByText('OpenBeta')).toBeInTheDocument()
    expect(within(logoView.container).getByRole('link')).toHaveAttribute('href', '/')
    expect(logoView.container.querySelector('svg')).toHaveClass('w-16', 'h-16')
    logoView.unmount()

    const mobileLinkView = render(
      <MobileLink link='https://example.com' image='badge.png' description='Download app' className='mr-2' />
    )
    expect(within(mobileLinkView.container).getByRole('link')).toHaveAttribute('href', 'https://example.com')
    expect(within(mobileLinkView.container).getByAltText('Download app')).toHaveAttribute('src', 'badge.png')
  })

  it('renders SeoTags defaults and custom metadata', () => {
    // React 19 hoists <title>/<meta>/<link> tags to document.head wherever they're
    // rendered in the tree, so assertions query document.head rather than container.
    const { rerender } = render(<SeoTags title='Climb Page' />)
    expect(document.head.querySelector('meta[property="og:title"]')).toHaveAttribute('content', 'Climb Page')
    expect(document.head.querySelector('meta[name="author"]')).toHaveAttribute('content', 'hello@openbeta.io')
    expect(document.head.querySelector('meta[name="keywords"]')).toHaveAttribute(
      'content',
      'rock climbing wiki, climbing api, climbing beta, climbing guidebooks, openbeta, open data'
    )
    expect(document.head.querySelectorAll('meta[property="og:image"]')).toHaveLength(1)

    rerender(
      <SeoTags
        title='Custom'
        description='Custom description'
        keywords={['trad', 'sport']}
        images={['img1.jpg', 'img2.jpg']}
        author='Jane Doe'
      />
    )
    expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute('content', 'Custom description')
    expect(document.head.querySelector('meta[name="keywords"]')).toHaveAttribute('content', 'trad,sport')
    expect(document.head.querySelector('meta[name="author"]')).toHaveAttribute('content', 'Jane Doe')
    expect(document.head.querySelectorAll('meta[property="og:image"]')).toHaveLength(2)
    expect(document.head.querySelectorAll('meta[name="twitter:image"]')).toHaveLength(2)
  })

  it('copies share URLs and resets copied state after timeout', () => {
    jest.useFakeTimers()
    render(<SharePageURLButton path='/area/area-1' name='Yosemite Valley' />)
    const button = screen.getByRole('button', { name: 'Copy Link' })
    expect(screen.getByTestId('controlled-tooltip')).toHaveAttribute('data-open', 'false')
    fireEvent.click(button)
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      `${process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'}/area/area-1/yosemite-valley`
    )
    expect(screen.getByTestId('controlled-tooltip')).toHaveAttribute('data-open', 'true')

    act(() => {
      jest.advanceTimersByTime(3000)
    })
    expect(screen.getByTestId('controlled-tooltip')).toHaveAttribute('data-open', 'false')

    const { rerender } = render(<SharePageURLButton path='/area/area-1' name='' />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Copy Link' })[1])
    expect(navigator.clipboard.writeText).toHaveBeenLastCalledWith(
      `${process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'}/area/area-1`
    )
    rerender(<SharePageURLButton path='/area/area-1' name='' />)
    jest.useRealTimers()
  })
})
