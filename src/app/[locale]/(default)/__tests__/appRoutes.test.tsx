import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { redirect, useSearchParams, notFound } from 'next/navigation'
import { signIn, useSession } from 'next-auth/react'
import Home, { generateMetadata as homeMetadata } from '../page'
import AboutPage, { generateMetadata as aboutMetadata } from '../about/page'
import LoginPage from '../login/page'
import PulsePage from '../pulse/page'
import ChangeUsernamePage, { generateMetadata as changeUsernameMetadata } from '../account/change-username/page'
import EditProfilePage, { generateMetadata as editProfileMetadata } from '../account/edit-profile/page'
import EditPage, { generateMetadata as editMetadata, revalidate as editRevalidate } from '../edit/page'
import UsersPage, { generateMetadata as usersMetadata } from '../../basecamp/users/page'
import OrganizationsPage, { generateMetadata as organizationsMetadata } from '../../basecamp/organizations/page'
import BasecampLayout, { dynamic as basecampDynamic } from '../../basecamp/layout'
import TopoPage from '../../(area)/topo/[id]/page'
import { GalleryThumbnails } from '../../(area)/topo/[id]/components/GalleryThumbnails'
import NotFound, { generateMetadata as notFoundMetadata } from '../../not-found'
import sitemap from '../../../sitemap'
import { getSummaryReport } from '../../../../js/graphql/opencollective'
import { getTagsLeaderboard } from '../../../../js/graphql/pulse'
import { getChangeHistoryServerSide } from '../../../../js/graphql/contribAPI'
import { getArea } from '../../../../js/graphql/getArea'
import { graphqlClient } from '../../../../js/graphql/Client'

jest.mock('next/navigation', () => ({
  useSearchParams: jest.fn(),
  redirect: jest.fn(),
  notFound: jest.fn()
}))
jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signIn: jest.fn(),
  SessionProvider: ({ children }: any) => <div data-testid='session-provider'>{children}</div>
}))
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ src, alt, width, height, className, fill, ...rest }: any) => (
    <img src={typeof src === 'string' ? src : src?.src} alt={alt} width={width} height={height} className={className} {...rest} />
  )
}))
jest.mock('next/dynamic', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    __esModule: true,
    default: () => () => React.createElement('div', { 'data-testid': 'dynamic-component' })
  }
})
jest.mock('../components/LandingHero', () => ({ LandingHero: () => <div data-testid='landing-hero' /> }))
jest.mock('../components/LatestContributions', () => ({ LatestContributions: () => <div data-testid='latest-contributions' /> }))
jest.mock('../components/FinancialContributors', () => ({ FinancialContributors: () => <div data-testid='financial-contributors' /> }))
jest.mock('../components/RecentTags', () => ({ RecentTags: () => <div data-testid='recent-tags' /> }))
jest.mock('../components/USAToC', () => ({ USAToC: () => <div data-testid='usa-toc' /> }))
jest.mock('../components/InternationalToC', () => ({ InternationalToC: () => <div data-testid='international-toc' /> }))
jest.mock('../components/Volunteers', () => ({ Volunteers: () => <div data-testid='volunteers' /> }))
jest.mock('../pulse/TagsLeaderboard', () => ({
  __esModule: true,
  default: ({ tagsLeaderboard }: any) => (
    <div data-testid='tags-leaderboard'>{tagsLeaderboard.allTime.totalMediaWithTags}</div>
  )
}))
jest.mock('../../../../js/graphql/opencollective', () => ({ getSummaryReport: jest.fn() }))
jest.mock('../../../../js/graphql/pulse', () => ({ getTagsLeaderboard: jest.fn() }))
jest.mock('../../../../js/graphql/contribAPI', () => ({
  getChangeHistoryServerSide: jest.fn()
}))
jest.mock('../../../../js/graphql/getArea', () => ({ getArea: jest.fn() }))
jest.mock('../../../../js/graphql/Client', () => ({
  graphqlClient: { query: jest.fn() }
}))
jest.mock('../../../../components/edit/RecentChangeHistory', () => ({
  __esModule: true,
  default: ({ history }: any) => <div data-testid='recent-history' data-count={String(history.length)} />
}))
jest.mock('../../../../components/users/account/UsernameChangeForm', () => ({
  UsernameChangeForm: () => <div data-testid='username-change-form' />
}))
jest.mock('../../../../components/users/account/UpdateProfileForm', () => ({
  UpdateProfileForm: () => <div data-testid='update-profile-form' />
}))
jest.mock('../../../../components/users/account/AccountLayout', () => ({
  AccountLayout: ({ form }: any) => <div data-testid='account-layout'>{form}</div>
}))
jest.mock('../../../../components/layout', () => ({
  __esModule: true,
  default: ({ children }: any) => <div data-testid='basecamp-layout'>{children}</div>
}))
jest.mock('../../../../components/ui/Button', () => ({
  LinkButton: ({ href, children, buttonProps }: any) => (
    <a href={href} data-disabled={String(Boolean(buttonProps?.disabled))}>{children}</a>
  )
}))
jest.mock('../header', () => ({
  Logo: () => <div data-testid='not-found-logo'>Logo</div>
}))
jest.mock('../../../../components/search/XSearch', () => ({
  XSearchMinimal: () => <div data-testid='x-search-minimal' />
}))
jest.mock('../../../../assets/illustrations/alien-2-89', () => ({
  __esModule: true,
  default: () => <div data-testid='alien-illustration' />
}))

const mockedUseSearchParams = useSearchParams as jest.Mock
const mockedRedirect = redirect as jest.Mock
const mockedNotFound = notFound as jest.Mock
const mockedSignIn = signIn as jest.Mock
const mockedUseSession = useSession as jest.Mock
const mockedGetSummaryReport = getSummaryReport as jest.Mock
const mockedGetTagsLeaderboard = getTagsLeaderboard as jest.Mock
const mockedGetChangeHistoryServerSide = getChangeHistoryServerSide as jest.Mock
const mockedGetArea = getArea as jest.Mock
const mockedGraphqlQuery = graphqlClient.query as jest.Mock

const media = [
  { id: 'm1', mediaUrl: '/one.jpg', width: 1000, height: 500, entityTags: [], uploadTime: '', format: '', size: 0 },
  { id: 'm2', mediaUrl: '/two.jpg', width: 800, height: 800, entityTags: [], uploadTime: '', format: '', size: 0 }
] as any[]

describe('remaining app routes and pages', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedNotFound.mockImplementation(() => { throw new Error('NEXT_NOT_FOUND') })
    mockedRedirect.mockReturnValue(undefined)
    mockedSignIn.mockResolvedValue(undefined)
    mockedUseSession.mockReturnValue({ status: 'unauthenticated' })
    mockedUseSearchParams.mockReturnValue({ get: jest.fn(() => '/dashboard') })
    mockedGetSummaryReport.mockResolvedValue({
      totalRaised: 500,
      donors: [{ account: { id: 'd1', name: 'Donor One', imageUrl: '/d.png' } }]
    })
    mockedGetTagsLeaderboard.mockResolvedValue({
      allTime: { totalMediaWithTags: 77 },
      lastWeek: {},
      lastMonth: {}
    })
    mockedGetChangeHistoryServerSide.mockResolvedValue([{ id: 'h1' }, { id: 'h2' }])
    mockedGetArea.mockResolvedValue({ area: { areaName: 'Yosemite', media } })
    mockedGraphqlQuery.mockResolvedValue({
      data: { areas: [{ uuid: 'area-1' }, { uuid: 'area-2' }] }
    })
  })

  it('advertises the public locale URLs for home and about', async () => {
    const params = Promise.resolve({ locale: 'es' })
    expect((await homeMetadata({ params })).alternates).toMatchObject({
      canonical: 'https://openbeta.io/es',
      languages: { en: 'https://openbeta.io/', es: 'https://openbeta.io/es' }
    })
    expect((await aboutMetadata({ params })).alternates?.canonical).toBe('https://openbeta.io/es/about')
  })

  it('renders the home page sections', async () => {
    const element = await Home()
    render(element)
    expect(screen.getByTestId('landing-hero')).toBeInTheDocument()
    expect(screen.getByTestId('recent-tags')).toBeInTheDocument()
    expect(screen.getByTestId('latest-contributions')).toBeInTheDocument()
    expect(screen.getByTestId('international-toc')).toBeInTheDocument()
    expect(screen.getByTestId('usa-toc')).toBeInTheDocument()
    expect(screen.getByTestId('financial-contributors')).toBeInTheDocument()
    expect(screen.getByTestId('volunteers')).toBeInTheDocument()
  })

  it('renders about page with hero, values and donation sections', () => {
    render(<AboutPage />)
    expect(screen.getByRole('heading', { name: 'A Free Resource For Climbers' })).toBeInTheDocument()
    expect(screen.getByText('Our values')).toBeInTheDocument()
    expect(screen.getByText('Free & Open Source')).toBeInTheDocument()
    expect(screen.getByText('Climbing data is the building block of knowledge')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Flyboy/ })).toHaveAttribute(
      'href',
      '/climb/197b6958-c871-5c81-b463-d493d7515656'
    )
    expect(screen.getByRole('link', { name: 'Donate now' })).toHaveAttribute(
      'href',
      'https://opencollective.com/openbeta'
    )
  })

  it('handles login redirects and sign in by auth status', async () => {
    mockedUseSession.mockReturnValue({ status: 'authenticated' })
    const { unmount } = render(<LoginPage />)
    expect(screen.getByText('Please wait...')).toBeInTheDocument()
    await waitFor(() => expect(mockedRedirect).toHaveBeenCalledWith('/dashboard'))
    unmount()

    mockedUseSession.mockReturnValue({ status: 'unauthenticated' })
    render(<LoginPage />)
    await waitFor(() => expect(mockedSignIn).toHaveBeenCalledWith('auth0'))
  })

  it('renders pulse financial report and tags summary', async () => {
    const element = await PulsePage()
    render(element)
    expect(screen.getByText('Photos with tags')).toBeInTheDocument()
    expect(screen.getAllByText('77').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByTestId('tags-leaderboard')).toHaveTextContent('77')
    expect(screen.getByRole('heading', { name: 'Donations' })).toBeInTheDocument()
    expect(screen.getByText(/we've raised \$500/)).toBeInTheDocument()
    expect(screen.getByText('Donor One')).toBeInTheDocument()
  })

  it('renders account pages and edit page history', async () => {
    expect((await changeUsernameMetadata({ params: Promise.resolve({ locale: 'en' }) })).title).toBe('Change username')
    expect((await editProfileMetadata({ params: Promise.resolve({ locale: 'en' }) })).title).toBe('Edit profile')
    const { rerender } = render(<ChangeUsernamePage />)
    expect(screen.getByTestId('account-layout')).toContainElement(screen.getByTestId('username-change-form'))
    rerender(<EditProfilePage />)
    expect(screen.getByTestId('account-layout')).toContainElement(screen.getByTestId('update-profile-form'))

    expect((await editMetadata({ params: Promise.resolve({ locale: 'en' }) })).title).toBe('Contribute to OpenBeta')
    expect(editRevalidate).toBe(1800)
    const editElement = await EditPage()
    render(editElement)
    expect(screen.getByText('Recent history')).toBeInTheDocument()
    expect(mockedGetChangeHistoryServerSide).toHaveBeenCalled()
    expect(screen.getAllByTestId('recent-history')[0]).toHaveAttribute('data-count', '2')
  })

  it('renders basecamp users/organizations pages and layout', async () => {
    const params = Promise.resolve({ locale: 'es' })
    expect((await usersMetadata({ params })).title).toBe('Gestión de usuarios')
    expect((await organizationsMetadata({ params })).title).toBe('Gestión de organizaciones')
    const usersView = render(<UsersPage />)
    expect((await usersMetadata({ params: Promise.resolve({ locale: 'en' }) })).title).toBe('User Management')
    expect(screen.getByTestId('dynamic-component')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute('data-disabled', 'true')
    expect(screen.getByRole('link', { name: 'Organizations' })).toHaveAttribute('href', '/basecamp/organizations')
    usersView.unmount()

    render(<OrganizationsPage />)
    expect((await organizationsMetadata({ params: Promise.resolve({ locale: 'en' }) })).title).toBe('Organization Management')
    expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute('href', '/basecamp/users')
    expect(screen.getByRole('link', { name: 'Organizations' })).toHaveAttribute('data-disabled', 'true')

    expect(basecampDynamic).toBe('force-dynamic')
    const layoutView = render(<BasecampLayout><div>Child</div></BasecampLayout>)
    expect(screen.getByTestId('session-provider')).toContainElement(screen.getByText('Child'))
    layoutView.unmount()
  })

  it('renders topo page and gallery thumbnail selection', async () => {
    const element = await TopoPage({ params: Promise.resolve({ id: 'area-1' }) })
    const { container } = render(element)
    expect(screen.getByRole('heading', { name: 'Yosemite' })).toBeInTheDocument()
    const images = container.querySelectorAll('img')
    expect(images).toHaveLength(3)
    expect(images[2]).toHaveAttribute('src', '/one.jpg')
    expect(container.querySelector('.ring-2')).toBeInTheDocument()
    fireEvent.click(container.querySelectorAll('.hover\\:cursor-pointer')[1])
    expect(container.querySelectorAll('img')[2]).toHaveAttribute('src', '/two.jpg')

    mockedGetArea.mockResolvedValueOnce(null)
    await expect(TopoPage({ params: Promise.resolve({ id: 'missing' }) })).rejects.toThrow('NEXT_NOT_FOUND')
    mockedGetArea.mockResolvedValueOnce({ area: null })
    await expect(TopoPage({ params: Promise.resolve({ id: 'missing' }) })).rejects.toThrow('NEXT_NOT_FOUND')
  })

  it('renders gallery thumbnails empty media state', () => {
    const { container } = render(<GalleryThumbnails {...({ media: [] } as any)} />)
    expect(container.querySelectorAll('img')).toHaveLength(0)
  })

  it('renders not-found page and exports metadata', async () => {
    expect((await notFoundMetadata({ params: Promise.resolve({ locale: 'en' }) })).title).toBe('404 Page not found - OpenBeta')
    render(<NotFound />)
    expect(screen.getByRole('heading', { name: 'Oops!' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Home/ })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: /GitHub issues/ })).toHaveAttribute(
      'href',
      'https://github.com/OpenBeta/open-tacos/issues'
    )
    expect(screen.getByTestId('alien-illustration')).toBeInTheDocument()
  })

  it('builds sitemap static, area and classic climb entries', async () => {
    const entries = await sitemap()
    expect(entries).toHaveLength(52)
    expect(entries[0]).toEqual({
      url: 'http://localhost:3000/about',
      alternates: { languages: { en: 'http://localhost:3000/about', es: 'http://localhost:3000/es/about' } },
      changeFrequency: 'monthly',
      priority: 1.0
    })
    expect(entries.some(entry => entry.url === 'http://localhost:3000/area/area-1')).toBe(true)
    expect(entries.some(entry => entry.url.includes('/climb/1609469e-2b62-558a-acef-f267536f1f3f'))).toBe(true)
    expect(mockedGraphqlQuery).toHaveBeenCalledWith(expect.objectContaining({
      variables: {
        filter: {
          field_compare: [
            { field: 'totalClimbs', num: 400, comparison: 'gt' },
            { field: 'density', num: 0.5, comparison: 'gt' }
          ]
        }
      }
    }))

    mockedGraphqlQuery.mockResolvedValueOnce({ data: null })
    const emptyAreas = await sitemap()
    expect(emptyAreas).toHaveLength(48)
  })
})
