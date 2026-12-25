import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NavigationLanguageProvider } from '../../../js/navigation/NavigationLanguage'
import { DesktopHeader } from '../components/DesktopHeader'
import { MobileHeader } from '../components/MobileHeader'
import { PageFooter } from '../components/PageFooter'

jest.mock('next/image', () => ({ alt }: { alt: string }) => <img alt={alt} />)
jest.mock('next-auth/react', () => ({
  useSession: () => ({ status: 'unauthenticated' })
}))
jest.mock('next/navigation', () => ({ useRouter: () => ({}) }))
jest.mock('../../../components/search/Autocomplete2', () => ({
  Autocomplete2: ({ label }: { label: JSX.Element }) => label
}))
jest.mock('../../../components/search/sources', () => ({}))
jest.mock('../../../components/search/sources/TypesenseXSearchSources', () => ({}))
jest.mock('../../../components/search/templates/ClimbResultXSearch', () => ({}))
jest.mock('swr/immutable', () => () => ({ data: { stargazers_count: 123 } }))
jest.mock('../../../components/finder/filters/MobileFilterBar', () => () => null)
jest.mock('../../../js/hooks/useMyProfileUrl', () => () => '/profile')
jest.mock('../../../assets/icons/github.inline.svg', () => () => null)
jest.mock('../../../assets/brand/openbeta-logo.svg', () => () => null)

function renderNavigation (): ReturnType<typeof render> {
  return render(
    <NavigationLanguageProvider>
      <DesktopHeader />
      <MobileHeader />
      <PageFooter />
    </NavigationLanguageProvider>
  )
}

describe('navigation language', () => {
  afterEach(() => {
    jest.restoreAllMocks()
    localStorage.clear()
  })

  it('matches regional preferences and remembers a manual selection across visits', async () => {
    jest.spyOn(navigator, 'languages', 'get').mockReturnValue(['fr', 'es-MX', 'en'])
    const user = userEvent.setup()
    const { unmount } = renderNavigation()
    const footer = within(screen.getByRole('contentinfo'))
    expect(footer.getByRole('link', { name: 'Haz una donación' })).toHaveAttribute('href', 'https://opencollective.com/openbeta')
    expect(screen.getByRole('link', { name: 'Mapas' })).toHaveAttribute('href', '/maps')
    expect(screen.getAllByRole('button', { name: 'Iniciar sesión' })).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Buscar vías' })).toHaveLength(2)
    expect(screen.getByRole('link', { name: /Destacar/ })).toHaveTextContent('123')
    await user.selectOptions(footer.getByRole('combobox', { name: 'Idioma de navegación' }), 'English')
    expect(screen.getByRole('link', { name: 'Maps' })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveAttribute('lang', 'en')

    unmount()
    renderNavigation()
    expect(screen.getByRole('combobox', { name: 'Navigation language' })).toHaveValue('en')
  })

  it('falls back to English for unknown preferences', () => {
    jest.spyOn(navigator, 'languages', 'get').mockReturnValue(['de-DE'])
    localStorage.setItem('openbeta-navigation-language', 'constructor')
    renderNavigation()
    expect(screen.getByRole('combobox')).toHaveValue('en')
    expect(screen.getByRole('link', { name: 'Make a donation' })).toBeInTheDocument()
  })

  it('supports switching languages when storage is blocked', async () => {
    jest.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US'])
    const blocked = (): never => { throw new DOMException('Storage disabled') }
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)

    renderNavigation()
    await userEvent.setup().selectOptions(screen.getByRole('combobox'), 'Español')
    expect(screen.getByRole('contentinfo')).toHaveAttribute('lang', 'es')
    expect(screen.getByRole('link', { name: 'Alemania' })).toHaveAttribute('href', expect.stringMatching(/germany$/))
  })
})
