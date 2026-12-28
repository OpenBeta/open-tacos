import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithIntl } from '@/tests/renderWithIntl'
import { XSearchMobile } from '@/components/search/XSearch'
import { DesktopHeader } from '../components/DesktopHeader'
import { MobileHeader } from '../components/MobileHeader'
import { PageFooter } from '../components/PageFooter'

jest.mock('next/image', () => ({ alt }: { alt: string }) => <img alt={alt} />)
jest.mock('next-auth/react', () => ({
  useSession: () => ({ status: mockStatus })
}))
let mockStatus = 'unauthenticated'
const mockPush = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => window.location.pathname
}))
jest.mock('../../../../components/search/Autocomplete2', () => ({
  Autocomplete2: ({ label }: { label: React.JSX.Element }) => label
}))
jest.mock('../../../../components/search/sources', () => ({}))
jest.mock('../../../../components/search/sources/TypesenseXSearchSources', () => ({}))
jest.mock('../../../../components/search/templates/ClimbResultXSearch', () => ({}))
jest.mock('swr/immutable', () => () => ({ data: { stargazers_count: 123 } }))
jest.mock('../../../../components/finder/filters/MobileFilterBar', () => () => null)
jest.mock('../../../../js/hooks/useMyProfileUrl', () => () => '/u/alice')
jest.mock('../../../../assets/icons/github.inline.svg', () => () => null)
jest.mock('../../../../assets/brand/openbeta-logo.svg', () => () => null)

describe('navigation language', () => {
  afterEach(() => {
    mockStatus = 'unauthenticated'
    jest.restoreAllMocks()
    window.history.replaceState({}, '', '/')
    document.cookie = 'NEXT_LOCALE=; Max-Age=0; Path=/'
    jest.clearAllMocks()
  })

  it('renders translated navigation and preserves external destinations and catalog slugs', () => {
    renderWithIntl(<><DesktopHeader /><MobileHeader /><PageFooter /><XSearchMobile /></>, 'es')
    const footer = within(screen.getByRole('contentinfo'))
    expect(footer.getByRole('combobox', { name: 'Idioma de navegación' })).toHaveValue('es')
    expect(footer.getByRole('link', { name: 'Haz una donación' })).toHaveAttribute('href', 'https://opencollective.com/openbeta')
    expect(screen.getByRole('link', { name: 'Mapas' })).toHaveAttribute('href', '/es/maps')
    expect(screen.getByRole('link', { name: 'Pulso' })).toHaveAttribute('href', '/es/pulse')
    expect(screen.getByRole('link', { name: 'Alemania' })).toHaveAttribute('href', expect.stringMatching(/^\/es\/area\/.+\/germany$/))
    expect(screen.getAllByRole('button', { name: 'Iniciar sesión' })).toHaveLength(2)
    expect(screen.getAllByRole('button', { name: 'Buscar vías' })).toHaveLength(3)
    expect(screen.getByRole('link', { name: /Dar una estrella/ })).toHaveTextContent('123')
  })

  it('localizes the authenticated account menu and its actions', async () => {
    mockStatus = 'authenticated'
    const user = userEvent.setup()
    renderWithIntl(<DesktopHeader />, 'es')
    await user.click(screen.getByRole('button', { name: 'Perfil' }))
    expect(screen.getByRole('menuitem', { name: 'Nuestro blog' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Cerrar sesión' })).toBeInTheDocument()
    await user.click(screen.getByRole('menuitem', { name: 'Configuración de cuenta' }))
    expect(mockPush).toHaveBeenCalledWith('/es/account/edit-profile')
  })

  it('opens the authenticated mobile More menu in Spanish', async () => {
    mockStatus = 'authenticated'
    renderWithIntl(<MobileHeader />, 'es')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Más' }))
    expect(screen.getByRole('link', { name: /Panel/ })).toHaveAttribute('href', '/es/u/alice')
    expect(screen.getByRole('link', { name: 'Configuración de cuenta' })).toHaveAttribute('href', '/es/account/edit-profile')
    expect(screen.getByRole('link', { name: 'Nuestro blog' })).toHaveAttribute('href', 'https://openbeta.io/blog')
    expect(screen.getByRole('link', { name: 'Documentación' })).toHaveAttribute('href', 'https://docs.openbeta.io')
  })

  it.each([
    ['en', 'es', '/area/abc/rock', '/es/area/abc/rock'],
    ['es', 'en', '/es/area/abc/rock', '/en/area/abc/rock']
  ] as const)('switches from %s to %s with local storage disabled', async (from, to, path, destination) => {
    const blocked = (): never => { throw new DOMException('Storage disabled') }
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
    const suffix = '?q=a%20b&tag=x&tag=y#map'
    const replace = jest.fn()
    const location = { ...window.location, pathname: path, search: suffix.split('#')[0], hash: '#map', replace }
    jest.spyOn(window, 'location', 'get').mockReturnValue(location)
    renderWithIntl(<PageFooter />, from)
    await userEvent.setup().selectOptions(screen.getByRole('combobox'), to)
    expect(replace).toHaveBeenCalledWith(destination + suffix)
  })
})
