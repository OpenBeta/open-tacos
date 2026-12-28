import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { useSession } from 'next-auth/react'
import CountryListSection from '../a/[[...slug]]/components/CountryListSection'
import { InternationalToC } from '../components/InternationalToC'
import { USAToC } from '../components/USAToC'
import { RecentTags } from '../components/RecentTags'
import { RecentImageCard } from '../components/RecentMediaCard'
import { LandingHero } from '../components/LandingHero'
import { CodeContributorsAction, DonateButton } from '../components/LandingCTA'
import { PageFooter } from '../components/PageFooter'
import { Volunteers } from '../components/Volunteers'
import { FinancialContributors } from '../components/FinancialContributors'
import { LatestContributions } from '../components/LatestContributions'
import { PostBody, PostHeader } from '../components/Post'
import { ShowEmailJS } from '../components/ShowEmailJS'
import { getMediaForFeedSC } from '../../../../js/graphql/gql/serverApi'
import { getUSATableOfContent } from '../../../../js/graphql/getPopularAreasUSA'
import { getSummaryReport } from '../../../../js/graphql/opencollective'

jest.mock('next/navigation', () => ({ useRouter: () => ({}), usePathname: () => '/' }))
jest.mock('next-auth/react', () => ({
  useSession: jest.fn()
}))
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ src, alt, fill, ...rest }: any) => (
    <img src={typeof src === 'string' ? src : src?.src} alt={alt} {...rest} />
  )
}))
jest.mock('../../../../js/graphql/Client', () => ({ graphqlClient: {} }))
jest.mock('../../../../js/graphql/gql/serverApi', () => ({
  getMediaForFeedSC: jest.fn()
}))
jest.mock('../../../../js/graphql/getPopularAreasUSA', () => ({
  getUSATableOfContent: jest.fn()
}))
jest.mock('../../../../js/graphql/opencollective', () => ({
  getSummaryReport: jest.fn()
}))
jest.mock('../../../../components/broadcast/AppAlert', () => ({
  AppAlert: ({ cookieStorageKey, message }: any) => (
    <div data-testid='app-alert' data-cookie={cookieStorageKey}>{message}</div>
  )
}))
jest.mock('../../../../components/ui/MediaCard', () => ({
  __esModule: true,
  default: ({ header, image, body, bordered }: any) => (
    <div data-testid='media-card' data-bordered={String(bordered)}>
      {header}{image}{body}
    </div>
  )
}))
jest.mock('../../../../components/media/TagList', () => ({
  __esModule: true,
  default: ({ mediaWithTags }: any) => (
    <div data-testid='tag-list'>{mediaWithTags.entityTags.map((tag: any) => tag.climbName).join(',')}</div>
  )
}))
jest.mock('../../../../components/media/Tag', () => ({
  resolver: jest.fn(() => ['https://example.com/tag'])
}))
jest.mock('../../../../components/Utils', () => ({
  ATagWrapper: ({ href, children, className }: any) => (
    <a href={href} className={className}>{children}</a>
  )
}))

const mockedUseSession = useSession as jest.Mock
const mockedGetMediaForFeedSC = getMediaForFeedSC as jest.Mock
const mockedGetUSATableOfContent = getUSATableOfContent as jest.Mock
const mockedGetSummaryReport = getSummaryReport as jest.Mock

describe('homepage and content components', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedUseSession.mockReturnValue({ status: 'unauthenticated' })
  })

  it('renders and filters country list with active and empty states', async () => {
    const countries: any[] = [
      { uuid: 'c1', areaName: 'Canada', totalClimbs: 10 },
      { uuid: 'c2', areaName: 'Germany', totalClimbs: 0 }
    ]
    const { container } = render(<CountryListSection countries={countries} />)
    expect(screen.getByText('All Countries')).toBeInTheDocument()
    const canadaLink = screen.getByText('Canada').closest('a')
    expect(canadaLink).toHaveAttribute('href', '/crag/c1')
    expect(canadaLink).not.toHaveAttribute('aria-disabled', 'true')
    const germanyLink = screen.getByText('Germany').closest('a')
    expect(germanyLink).toHaveAttribute('aria-disabled', 'true')
    expect(container.querySelector('.opacity-70')).toBeInTheDocument()

    const input = screen.getByPlaceholderText('Type a country name')
    fireEvent.change(input, { target: { value: 'Can' } })
    await waitFor(() => expect(screen.getByText('Canada')).toBeInTheDocument())
    expect(screen.queryByText('Germany')).not.toBeInTheDocument()

    fireEvent.change(input, { target: { value: '' } })
    expect(screen.getByText('Germany')).toBeInTheDocument()
  })

  it('renders international and USA tables of content', async () => {
    mockedGetUSATableOfContent.mockResolvedValue(new Map([
      ['California', {
        name: 'California',
        uuid: 'state-1',
        totalClimbs: 1234,
        areas: [{ uuid: 'area-1', areaName: 'Yosemite' }]
      }],
      ['Utah', {
        name: 'Utah',
        uuid: 'state-2',
        totalClimbs: 99,
        areas: []
      }]
    ]))
    const { rerender } = render(<InternationalToC />)
    expect(screen.getByRole('heading', { name: 'International' })).toBeInTheDocument()
    expect(screen.getAllByRole('link').length).toBeGreaterThan(0)

    const usaElement = await USAToC({})
    rerender(usaElement)
    expect(screen.getByRole('heading', { name: 'USA' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /California/ })).toHaveAttribute('href', '/area/state-1/california')
    expect(screen.getByText('1,234')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Yosemite' })).toHaveAttribute('href', '/area/area-1/yosemite')
    expect(screen.getByRole('link', { name: /Utah/ })).toBeInTheDocument()
  })

  it('renders RecentTags with filtered media and handles fetch errors', async () => {
    const oldIds = process.env.NEXT_PUBLIC_TEST_AREA_IDS
    process.env.NEXT_PUBLIC_TEST_AREA_IDS = 'excluded-area'
    const media = {
      mediaUrl: '/media/1.jpg',
      mediaWithTags: undefined,
      uploadTime: '2024-01-01T00:00:00.000Z',
      width: 100,
      height: 100,
      username: 'alice',
      entityTags: [{ climbName: 'Route', areaName: 'Yosemite', ancestors: 'USA, California' }]
    }
    mockedGetMediaForFeedSC.mockResolvedValueOnce([{ mediaWithTags: [{ ...media, entityTags: media.entityTags }] }])
    const { rerender, container } = render(await RecentTags({}))
    expect(screen.getByRole('heading', { name: 'Latest Photos' })).toBeInTheDocument()
    expect(container.querySelectorAll('[data-testid="media-card"]')).toHaveLength(1)

    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    mockedGetMediaForFeedSC.mockRejectedValueOnce(new Error('feed down'))
    await actAsync(async () => {
      const element = await RecentTags({})
      rerender(element)
    })
    expect(screen.getByRole('heading', { name: 'Latest Photos' })).toBeInTheDocument()
    expect(errorSpy).toHaveBeenCalledWith('Failed to fetch recent tags during build:', expect.any(Error))
    errorSpy.mockRestore()
    if (oldIds == null) delete process.env.NEXT_PUBLIC_TEST_AREA_IDS
    else process.env.NEXT_PUBLIC_TEST_AREA_IDS = oldIds
  })

  it('renders RecentImageCard with image loading and tag data', () => {
    const mediaWithTags: any = {
      mediaUrl: '/recent.jpg',
      uploadTime: '2024-03-04T00:00:00.000Z',
      width: 800,
      height: 600,
      username: 'alice',
      entityTags: [{ climbName: 'Flyboy', areaName: 'Bishop', ancestors: 'USA' }]
    }
    const { container } = render(<RecentImageCard mediaWithTags={mediaWithTags} bordered />)
    expect(screen.getByTestId('media-card')).toHaveAttribute('data-bordered', 'true')
    expect(screen.getByAltText(/Flyboy photo by alice at Bishop/)).toBeInTheDocument()
    expect(screen.getByTestId('tag-list')).toHaveTextContent('Flyboy')
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument()
    fireEvent.load(screen.getByAltText(/Flyboy photo by alice at Bishop/))
    expect(container.querySelector('.animate-pulse')).not.toBeInTheDocument()

    const noArea = render(
      <RecentImageCard
        mediaWithTags={{
          ...mediaWithTags,
          username: undefined,
          entityTags: [{}]
        }}
      />
    )
    expect(noArea.getByAltText('Climbing route photo by unknown user')).toBeInTheDocument()
  })

  it('renders LandingHero guest/authenticated states and landing CTAs', () => {
    const { rerender } = render(<LandingHero />)
    expect(screen.getByTestId('app-alert')).toHaveAttribute('data-cookie', 'suppress-join-us-banner')
    expect(screen.getByText('Share your climbing route knowledge!')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign up' })).toBeInTheDocument()

    mockedUseSession.mockReturnValue({ status: 'authenticated' })
    rerender(<LandingHero />)
    expect(screen.getByTestId('app-alert')).toHaveAttribute('data-cookie', 'suppress-test-area-banner')
    expect(screen.getByRole('link', { name: 'Test Area' })).toHaveAttribute(
      'href',
      `/area/${process.env.NEXT_PUBLIC_TEST_AREA_ID ?? '18c5dd5c-8186-50b6-8a60-ae2948c548d1'}/test-area`
    )

    render(<><CodeContributorsAction /><DonateButton /></>)
    expect(screen.getByRole('link', { name: 'Dev onboarding' })).toHaveAttribute(
      'href',
      'https://docs.openbeta.io/how-to-contribute/overview'
    )
    expect(screen.getByRole('link', { name: 'Donate' })).toHaveAttribute(
      'href',
      'https://opencollective.com/openbeta'
    )
  })

  it('renders PageFooter navigation and Sections', () => {
    render(<PageFooter />)
    expect(screen.getByText('OpenBeta')).toBeInTheDocument()
    expect(screen.getByText('Get involved')).toBeInTheDocument()
    expect(screen.getByText('Social')).toBeInTheDocument()
    expect(screen.getByText('The Org')).toBeInTheDocument()
    expect(screen.getByText('Source code')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Forums' })).toHaveAttribute('href', 'https://community.openbeta.io/')
  })

  it('renders Volunteers from fetched contributor data', async () => {
    ;(global as any).fetch = jest.fn().mockResolvedValueOnce({
      json: async () => ({
        contributors: [
          { login: 'alice', name: 'Alice', avatar_url: '/alice.png', profile: '', contributions: [] }
        ]
      })
    })
    const element = await Volunteers({})
    render(element)
    expect(screen.getByText('Volunteers')).toBeInTheDocument()
    expect(screen.getByText('Total: 1')).toBeInTheDocument()
    expect(screen.getByText('Alice')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Alice/ })).toHaveAttribute('href', 'https://github.com/alice')
    expect(screen.getByRole('link', { name: 'Dev onboarding' })).toBeInTheDocument()
  })

  it('renders FinancialContributors, LatestContributions, Post and ShowEmailJS', async () => {
    mockedGetSummaryReport.mockResolvedValueOnce({
      totalRaised: 1234,
      donors: [{ account: { id: 'd1', name: 'Backer One', imageUrl: '/b.png' } }]
    })
    const element = await FinancialContributors({})
    const { rerender } = render(element)
    expect(screen.getByText('Financial Contributors')).toBeInTheDocument()
    expect(screen.getByText('Total: $1,234.00')).toBeInTheDocument()
    expect(screen.getByText('Backer One')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Donate' })).toBeInTheDocument()

    const latest = await LatestContributions({})
    rerender(latest)
    expect(screen.getByText('Latest Contributions')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /View recent edits/ })).toHaveAttribute('href', '/edit')

    const { container } = render(
      <>
        <PostBody destUrl='/blog/post' mtime={new Date('2024-01-01')} title='A Post' />
        <PostHeader username='alice' />
        <PostHeader username={undefined} />
      </>
    )
    expect(screen.getByText('A Post')).toBeInTheDocument()
    expect(screen.getByText('alice')).toBeInTheDocument()
    expect(container.querySelectorAll('a').length).toBeGreaterThan(0)

    const emailView = render(<ShowEmailJS />)
    expect(within(emailView.container).queryByRole('link')).not.toBeInTheDocument()
    fireEvent.click(within(emailView.container).getByRole('button', { name: /Email us/ }))
    expect(within(emailView.container).getByRole('link', { name: 'hello@openbeta.io' })).toHaveAttribute(
      'href',
      'mailto:hello@openbeta.io'
    )
  })
})

async function actAsync (fn: () => Promise<void>): Promise<void> {
  await fn()
  await waitFor(() => {})
}
