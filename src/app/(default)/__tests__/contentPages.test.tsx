import { render, screen, within } from '@testing-library/react'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { getAreaPageRSC, getAreaRSC } from '../../../js/graphql/getAreaRSC'
import { getClimbByIdRSC } from '../../../js/graphql/getClimbRSC'
import AreaPage, { generateMetadata as generateAreaMetadata, revalidate as areaRevalidate } from '../area/[[...slug]]/page'
import ClimbPage, { revalidate as climbRevalidate } from '../climb/[[...slug]]/page'
import { ClimbData } from '../climb/[[...slug]]/components/ClimbData'
import UserHomePage, { generateStaticParams } from '../u/[...slug]/page'
import GalleryPage, { generateMetadata as generateGalleryMetadata, revalidate as galleryRevalidate } from '../gallery/[uuid]/page'
import PhotoPage from '../gallery/[uuid]/[photoId]/page'
import Modal from '../gallery/[uuid]/modal/[photoId]/page'
import { fetchAreaGalleryData, fetchClimbGalleryData, fetchGalleryData } from '../gallery/util/galleryUtils'
import { downloadPhoto } from '../gallery/util/downloadPhoto'
import { usePhotoData } from '../gallery/hooks/usePhotoData'
import useUserProfileCmd from '../../../js/hooks/useUserProfileCmd'

jest.mock('react-markdown', () => ({
  __esModule: true,
  default: ({ children }: any) => <div data-testid='markdown'>{children}</div>
}))
jest.mock('next/navigation', () => ({
  notFound: jest.fn(),
  permanentRedirect: jest.fn(),
  redirect: jest.fn()
}))
jest.mock('../../../js/graphql/getAreaRSC', () => ({
  getAreaRSC: jest.fn(),
  getAreaPageRSC: jest.fn()
}))
jest.mock('../../../js/graphql/getClimbRSC', () => ({
  getClimbByIdRSC: jest.fn()
}))
jest.mock('../../../js/configs/clientConfig', () => ({
  CLIENT_CONFIG: { CDN_BASE_URL: 'https://cdn.openbeta.test' }
}))
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ src, alt, fill, priority, unoptimized, ...rest }: any) => (
    <img src={typeof src === 'string' ? src : src?.src} alt={alt} {...rest} />
  )
}))
jest.mock('next/dynamic', () => ({
  __esModule: true,
  default: () => (props: any) => (
    <div data-testid='dynamic-user-gallery' data-uid={props.uid} data-post-id={props.postId ?? ''} />
  )
}))
jest.mock('../../../components/media/PhotoMontage', () => ({
  __esModule: true,
  default: ({ entityUuid, entityType, photoList, totalPhotos }: any) => (
    <div
      data-testid='photo-montage'
      data-uuid={entityUuid}
      data-type={entityType}
      data-total-photos={totalPhotos == null ? undefined : String(totalPhotos)}
    >
      {photoList.length}
    </div>
  ),
  UploadPhotoCTA: () => <div data-testid='upload-photo-cta'>Upload photo</div>,
  GallerySkeleton: () => <div data-testid='gallery-skeleton' />
}))
jest.mock('../../../components/breadcrumbs/AreaCrumbs', () => ({
  AreaCrumbs: ({ pathTokens, ancestors }: any) => (
    <div data-testid='area-crumbs'>{pathTokens.join('/')}|{ancestors.join(',')}</div>
  )
}))
jest.mock('../../../components/maps/AreaMap', () => ({
  LazyAreaMap: (props: any) => (
    <div data-testid='area-map' data-selected={String(props.selected)} data-subareas={String(props.subAreas?.length)} />
  )
}))
jest.mock('../../../components/edit/ArticleLastUpdate', () => ({
  ArticleLastUpdate: (props: any) => (
    <div data-testid='article-last-update' data-created={String(props.createdAt)} />
  )
}))
jest.mock('../../../components/lco/PageBanner', () => ({
  PageBanner: ({ orgs }: any) => <div data-testid='page-banner' data-orgs={String(orgs?.length)} />
}))
jest.mock('../../../components/crag/NeighboringRoute', () => ({
  NeighboringRoutesNav: ({ climbs }: any) => (
    <div data-testid='neighboring-nav' data-climbs={climbs.map((c: any) => c?.id ?? 'none').join(',')} />
  )
}))
jest.mock('../../../components/users/TickButton', () => ({
  __esModule: true,
  default: ({ climbId, name, grade }: any) => (
    <button data-testid='tick-button' data-climb-id={climbId} data-grade={grade}>{name}</button>
  )
}))
jest.mock('../../../components/ui/RouteGradeChip', () => ({
  __esModule: true,
  default: ({ gradeStr, safety }: any) => <span data-testid='grade-chip' data-safety={safety}>{gradeStr}</span>
}))
jest.mock('../../../components/users/PublicProfile', () => ({
  __esModule: true,
  default: ({ userProfile }: any) => (
    <div data-testid='public-profile' data-username={userProfile?.username} />
  )
}))
jest.mock('../../../js/hooks/useUserProfileCmd', () => ({
  __esModule: true,
  default: jest.fn()
}))
jest.mock('../components/AreaAndClimb/AreaAndClimbPageActions', () => ({
  AreaAndClimbPageActions: (props: any) => (
    <div
      data-testid='page-actions'
      data-uuid={props.uuid}
      data-name={props.name}
      data-target={String(props.targetType)}
      data-parent={props.parentUuid}
    />
  ),
  AreaPageActionsSkeleton: () => <div data-testid='actions-skeleton' />
}))
jest.mock('../area/[[...slug]]/sections/SubAreasSection', () => ({
  SubAreasSection: ({ area }: any) => (
    <div data-testid='subareas-section' data-count={String(area.children.length)} data-leaf={String(area.metadata.leaf)} />
  )
}))
jest.mock('../area/[[...slug]]/sections/ClimbListSection', () => ({
  ClimbListSection: ({ area, editMode }: any) => (
    <div data-testid='climb-list-section' data-count={String(area.climbs.length)} data-edit={String(editMode)} />
  )
}))
jest.mock('../climb/[[...slug]]/components/SiblingClimbs', () => ({
  SiblingClimbs: ({ climbId }: any) => <div data-testid='sibling-climbs' data-climb={climbId} />
}))
jest.mock('../climb/[[...slug]]/components/ContentBlock', () => ({
  ContentBlock: ({ content }: { content: { description: string } }) => (
    <div data-testid='content-block'>{content.description}</div>
  )
}))
jest.mock('../gallery/components/GalleryModalOpener', () => ({
  __esModule: true,
  default: ({ uuid, photoId, type }: any) => (
    <div data-testid='gallery-modal-opener' data-uuid={uuid} data-photo-id={photoId ?? ''} data-type={type} />
  )
}))
jest.mock('../gallery/components/ModalContent', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    __esModule: true,
    default: (props: any) => ({
      imageContent: React.createElement('div', { 'data-testid': 'modal-image' }, props.currentPhoto.id),
      sidebarContent: React.createElement('div', { 'data-testid': 'modal-sidebar' }, props.entityData.name)
    })
  }
})
jest.mock('../gallery/components/ModalWrapper', () => ({
  __esModule: true,
  default: (props: any) => (
    <div
      data-testid='modal-wrapper'
      data-current-index={String(props.currentIndex)}
      data-total={String(props.totalPhotos)}
      data-prev={props.prevPhoto?.id ?? 'none'}
      data-next={props.nextPhoto?.id ?? 'none'}
      data-base-path={props.basePath}
      data-entity-type={props.entityType}
    >
      {props.imageContainer}
      {props.sidebarContainer}
    </div>
  )
}))
jest.mock('../gallery/components/PhotoDisplay', () => ({
  __esModule: true,
  default: ({ photo, name, currentIndex, totalPhotos }: any) => (
    <div data-testid='photo-display' data-photo-id={photo.id} data-name={name} data-index={String(currentIndex)} data-total={String(totalPhotos)} />
  )
}))
jest.mock('../gallery/components/PhotoNavButtons', () => ({
  __esModule: true,
  default: (props: any) => (
    <div
      data-testid='photo-nav-buttons'
      data-prev={props.prevPhoto?.id ?? 'none'}
      data-next={props.nextPhoto?.id ?? 'none'}
      data-base-path={props.basePath}
    />
  )
}))
jest.mock('../gallery/components/ThumbnailStrip', () => ({
  __esModule: true,
  default: ({ photos, currentIndex, uuid, entityType }: any) => (
    <div data-testid='thumbnail-strip' data-count={String(photos.length)} data-index={String(currentIndex)} data-uuid={uuid} data-type={entityType} />
  )
}))

const mockedNotFound = notFound as unknown as jest.Mock
const mockedPermanentRedirect = permanentRedirect as unknown as jest.Mock
const mockedRedirect = redirect as unknown as jest.Mock
const mockedGetAreaRSC = getAreaRSC as unknown as jest.Mock
const mockedGetAreaPageRSC = getAreaPageRSC as unknown as jest.Mock
const mockedGetClimbByIdRSC = getClimbByIdRSC as unknown as jest.Mock
const mockedUseUserProfileCmd = useUserProfileCmd as unknown as jest.Mock

const areaUuid = '11111111-1111-4111-8111-111111111111'
const climbUuid = '22222222-2222-4222-8222-222222222222'

function makeMedia (id: string, overrides: any = {}): any {
  return {
    id,
    mediaUrl: `/media/${id}.jpg`,
    width: 1000,
    height: 800,
    entityTags: [{ climbName: `Climb ${id}`, areaName: 'Yosemite' }],
    ...overrides
  }
}

function makeArea (overrides: any = {}): any {
  return {
    id: 'area-id',
    uuid: areaUuid,
    areaName: 'Yosemite Valley',
    pathTokens: ['USA', 'California', 'Yosemite Valley'],
    ancestors: ['USA', 'California'],
    content: { description: 'A beautiful valley', areaLocation: 'California' },
    metadata: { lat: 37.8, lng: -119.5, leaf: false, bbox: [-120, 37, -119, 38], polygon: null },
    authorMetadata: { createdAt: 1700000000000, createdByUser: 'alice', updatedAt: null, updatedByUser: null },
    organizations: [{ id: 'org-1' }, { id: 'org-2' }],
    media: [makeMedia('m1')],
    children: [{ uuid: 'child-1' }, { uuid: 'child-2' }],
    climbs: [],
    gradeContext: 'US',
    ...overrides
  }
}

function makeClimb (overrides: any = {}): any {
  const parent: any = {
    id: 'area-1',
    uuid: 'area-1',
    areaName: 'Yosemite',
    gradeContext: 'US',
    metadata: { isBoulder: false, bbox: [-120, 37, -119, 38], polygon: null },
    climbs: []
  }
  const climb: any = {
    id: climbUuid,
    name: 'Middle Route',
    type: { sport: true, trad: false, bouldering: false },
    grades: { yds: '5.12a' },
    safety: 'PG13',
    length: 120,
    fa: 'FA Alice',
    metadata: { leftRightIndex: 1 },
    ancestors: ['USA', 'California'],
    pathTokens: ['USA', 'California', 'Yosemite'],
    content: { description: 'Classic line' },
    parent,
    media: [makeMedia('cm1')],
    authorMetadata: { createdAt: 1700000000000, updatedAt: null, createdByUser: 'alice', updatedByUser: null },
    ...overrides
  }
  climb.parent.climbs = [
    { id: 'left-climb', name: 'Left Route', metadata: { leftRightIndex: 0 } },
    climb,
    { id: 'right-climb', name: 'Right Route', metadata: { leftRightIndex: 2 } }
  ]
  return climb
}

describe('area and climb content pages', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedNotFound.mockImplementation(() => { throw new Error('NEXT_NOT_FOUND') })
    mockedPermanentRedirect.mockImplementation(() => { throw new Error('NEXT_PERMANENT_REDIRECT') })
    mockedRedirect.mockImplementation(() => { throw new Error('NEXT_REDIRECT') })
    mockedGetAreaRSC.mockResolvedValue({ area: makeArea() })
    mockedGetAreaPageRSC.mockResolvedValue({ area: makeArea(), mediaTotalCount: 1 })
    mockedGetClimbByIdRSC.mockResolvedValue(makeClimb())
    mockedUseUserProfileCmd.mockReturnValue({
      getUserPublicPage: jest.fn().mockResolvedValue({
        profile: { username: 'alice' }
      })
    })
  })

  it('renders area page with child areas, media, map and metadata', async () => {
    expect(areaRevalidate).toBe(2592000)
    const element = await AreaPage({ params: Promise.resolve({ slug: [areaUuid, 'yosemite-valley'] }) })
    const { container } = render(element)

    expect(screen.getByRole('heading', { level: 1, name: 'Yosemite Valley' })).toBeInTheDocument()
    expect(screen.getByTestId('photo-montage')).toHaveTextContent('1')
    expect(screen.getByTestId('photo-montage')).toHaveAttribute('data-uuid', areaUuid)
    expect(screen.getByTestId('photo-montage')).toHaveAttribute('data-total-photos', '1')
    expect(screen.getByTestId('page-actions')).toHaveAttribute('data-uuid', areaUuid)
    expect(screen.getByTestId('page-actions')).toHaveAttribute('data-name', 'Yosemite Valley')
    expect(screen.getByTestId('page-actions')).toHaveAttribute('data-parent', areaUuid)
    expect(screen.getByTestId('area-crumbs')).toHaveTextContent('USA/California/Yosemite Valley|USA,California')
    expect(screen.getByTestId('area-map')).toHaveAttribute('data-selected', 'area-id')
    expect(screen.getByTestId('area-map')).toHaveAttribute('data-subareas', '2')
    expect(screen.getByTestId('subareas-section')).toHaveAttribute('data-count', '2')
    expect(screen.getByTestId('climb-list-section')).toHaveAttribute('data-count', '0')
    expect(screen.getByTestId('page-banner')).toHaveAttribute('data-orgs', '2')
    expect(screen.getByTestId('article-last-update')).toHaveAttribute('data-created', '1700000000000')
    expect(screen.getByRole('link', { name: /Edit/ })).toHaveAttribute(
      'href',
      `/editArea/${areaUuid}/general#description`
    )
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('target', '_new')
    expect(screen.getByText('A beautiful valley')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Location' })).not.toBeInTheDocument()
    expect(container.querySelector('a[href="https://www.google.com/maps/place/37.8,-119.5"]')).toBeInTheDocument()
    expect(container.textContent).toContain('37.80000, -119.50000')
  })

  it('renders the grade distribution on the area page when discipline thresholds are met', async () => {
    mockedGetAreaPageRSC.mockResolvedValueOnce({
      area: makeArea({
        aggregate: {
          byGrade: [
            { label: '5.10a', count: 6 },
            { label: '5.11a', count: 4 },
            { label: 'V3', count: 10 }
          ],
          byDiscipline: {
            sport: { total: 6 },
            trad: { total: 4 },
            tr: { total: 0 },
            boulder: { total: 10 },
            aid: { total: 0 }
          }
        }
      }),
      mediaTotalCount: 1
    })
    render(await AreaPage({ params: Promise.resolve({ slug: [areaUuid, 'yosemite-valley'] }) }))

    expect(screen.getByRole('heading', { level: 3, name: 'Grade distribution' })).toBeInTheDocument()
    const yds = screen.getByRole('figure', { name: 'YDS grade distribution, 10 routes' })
    const ydsTable = within(yds).getByRole('table', { name: 'YDS grade distribution' })
    expect(within(ydsTable).getByRole('row', { name: /5\.10.*6/ })).toBeInTheDocument()
    expect(within(ydsTable).getByRole('row', { name: /5\.11.*4/ })).toBeInTheDocument()

    const vScale = screen.getByRole('figure', { name: 'V-scale grade distribution, 10 boulders' })
    expect(within(vScale).getByRole('table', { name: 'V-scale grade distribution' })).toBeInTheDocument()
  })

  it('renders area page with a bounded media preview and total photo count', async () => {
    const previewMedia = Array.from({ length: 5 }, (_, i) => makeMedia(`preview-${i}`))
    mockedGetAreaPageRSC.mockResolvedValueOnce({
      area: makeArea({ media: previewMedia }),
      mediaTotalCount: 3261
    })
    const element = await AreaPage({ params: Promise.resolve({ slug: [areaUuid, 'yosemite-valley'] }) })
    render(element)

    const montage = screen.getByTestId('photo-montage')
    expect(montage).toHaveTextContent('5')
    expect(montage).toHaveAttribute('data-total-photos', '3261')
    expect(mockedGetAreaPageRSC).toHaveBeenCalledWith(areaUuid)
  })

  it('decodes HTML entities in area and climb names', async () => {
    mockedGetAreaPageRSC.mockResolvedValueOnce({ area: makeArea({ areaName: 'Yosemite &amp; Valley' }), mediaTotalCount: 1 })
    const areaElement = await AreaPage({ params: Promise.resolve({ slug: [areaUuid, 'yosemite-and-valley'] }) })
    const { unmount } = render(areaElement)

    expect(screen.getByRole('heading', { level: 1, name: 'Yosemite & Valley' })).toBeInTheDocument()
    expect(screen.getByTestId('page-actions')).toHaveAttribute('data-name', 'Yosemite & Valley')
    unmount()

    mockedGetAreaPageRSC.mockResolvedValueOnce({ area: makeArea({ areaName: 'Yosemite &amp; Valley' }), mediaTotalCount: 1 })
    const metadata = await generateAreaMetadata({ params: Promise.resolve({ slug: [areaUuid, 'yosemite-and-valley'] }) })
    expect(metadata.title).toContain('Yosemite & Valley')

    const climb = makeClimb({ name: 'Climb &amp; Route' })
    mockedGetClimbByIdRSC.mockResolvedValueOnce(climb)
    const climbElement = await ClimbPage({ params: Promise.resolve({ slug: [climbUuid, 'climb-and-route'] }) })
    render(climbElement)

    expect(screen.getByRole('heading', { level: 1, name: 'Climb & Route' })).toBeInTheDocument()
    expect(screen.getByTestId('tick-button')).toHaveTextContent('Climb & Route')
    expect(screen.getByTestId('page-actions')).toHaveAttribute('data-name', 'Climb & Route')
  })

  it('renders area empty-description/location CTAs and no-media upload CTA', async () => {
    mockedGetAreaPageRSC.mockResolvedValueOnce({
      area: makeArea({
        metadata: { lat: 37.8, lng: -119.5, leaf: true, bbox: [-120, 37, -119, 38], polygon: null },
        media: [],
        content: { description: '', areaLocation: '   ' },
        children: []
      }),
      mediaTotalCount: 0
    })
    const element = await AreaPage({ params: Promise.resolve({ slug: [areaUuid, 'yosemite-valley'] }) })
    render(element)

    expect(screen.getByTestId('upload-photo-cta')).toBeInTheDocument()
    expect(screen.queryByTestId('photo-montage')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Location' })).toBeInTheDocument()
    const addDescription = screen.getByRole('link', { name: /add a description/ })
    expect(addDescription).toHaveAttribute('href', `/editArea/${areaUuid}/general#description`)
    const addLocation = screen.getByRole('link', { name: /add a location/ })
    expect(addLocation).toHaveAttribute('href', `/editArea/${areaUuid}/general#areaLocation`)
    expect(screen.getAllByRole('alert').length).toBeGreaterThanOrEqual(2)
  })

  it('generates area metadata and handles redirects/notFound', async () => {
    const metadata = await generateAreaMetadata({ params: Promise.resolve({ slug: [areaUuid, 'yosemite-valley'] }) })
    expect(metadata).toMatchObject({
      title: 'Yosemite Valley climbing area',
      description: 'Community knowledge • California • Yosemite Valley',
      alternates: {
        canonical: `https://openbeta.io/area/${areaUuid}/yosemite-valley`
      },
      openGraph: {
        description: 'Community knowledge • California • Yosemite Valley',
        images: 'https://cdn.openbeta.test/media/m1.jpg?w=1200&q=75'
      }
    })
    expect(mockedGetAreaPageRSC).toHaveBeenCalledWith(areaUuid, 'cache-first')

    mockedGetAreaPageRSC.mockResolvedValueOnce({
      area: makeArea({
        pathTokens: ['Yosemite Valley'],
        media: []
      }),
      mediaTotalCount: 0
    })
    const second = await generateAreaMetadata({ params: Promise.resolve({ slug: [areaUuid, 'yosemite-valley'] }) })
    expect(second.description).toBe('Community knowledge • Yosemite Valley')
    expect(second.openGraph).toEqual({ description: 'Community knowledge • Yosemite Valley' })

    mockedGetAreaPageRSC.mockResolvedValueOnce(null)
    await expect(generateAreaMetadata({ params: Promise.resolve({ slug: [areaUuid] }) })).resolves.toEqual({})

    mockedGetAreaPageRSC.mockResolvedValueOnce({ area: null, mediaTotalCount: 0 })
    await expect(generateAreaMetadata({ params: Promise.resolve({ slug: [areaUuid] }) })).resolves.toEqual({})

    await expect(AreaPage({ params: Promise.resolve({ slug: [areaUuid, 'wrong'] }) })).rejects.toThrow('NEXT_PERMANENT_REDIRECT')
    expect(mockedPermanentRedirect).toHaveBeenCalledWith(`/area/${areaUuid}/yosemite-valley`)

    mockedGetAreaPageRSC.mockResolvedValueOnce(null)
    await expect(AreaPage({ params: Promise.resolve({ slug: [areaUuid, 'yosemite-valley'] }) })).rejects.toThrow('NEXT_NOT_FOUND')

    await expect(AreaPage({ params: Promise.resolve({ slug: [] }) })).rejects.toThrow('NEXT_NOT_FOUND')
    await expect(AreaPage({ params: Promise.resolve({ slug: ['not-a-uuid'] }) })).rejects.toThrow('NEXT_NOT_FOUND')
  })

  it('renders climb page with neighboring routes, content and map', async () => {
    expect(climbRevalidate).toBe(2592000)
    const climb = makeClimb()
    mockedGetClimbByIdRSC.mockResolvedValueOnce(climb)
    const element = await ClimbPage({ params: Promise.resolve({ slug: [climbUuid, 'middle-route'] }) })
    const { container } = render(element)

    expect(screen.getByRole('heading', { level: 1, name: 'Middle Route' })).toBeInTheDocument()
    expect(screen.getByTestId('page-actions')).toHaveAttribute('data-uuid', climbUuid)
    expect(screen.getByTestId('page-actions')).toHaveAttribute('data-parent', 'area-1')
    expect(screen.getByTestId('neighboring-nav')).toHaveAttribute('data-climbs', 'left-climb,right-climb')
    expect(screen.getByTestId('grade-chip')).toHaveTextContent('5.12a')
    expect(screen.getByRole('link', { name: 'sport' })).toBeInTheDocument()
    expect(screen.getByTestId('tick-button')).toHaveAttribute('data-climb-id', climbUuid)
    expect(screen.getByTestId('tick-button')).toHaveAttribute('data-grade', '5.12a')
    expect(screen.getByTestId('content-block')).toHaveTextContent('Classic line')
    expect(screen.getByTestId('sibling-climbs')).toHaveAttribute('data-climb', climbUuid)
    expect(screen.getByTestId('photo-montage')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-testid="area-map"]')).toHaveLength(2)
    expect(screen.getByTestId('area-crumbs')).toBeInTheDocument()
    expect(screen.getByText('120m')).toBeInTheDocument()
    expect(screen.getByText('FA Alice')).toBeInTheDocument()
    expect(screen.getByTestId('article-last-update')).toBeInTheDocument()
  })

  it('renders each pitch in number order with its own grade, disciplines and details', async () => {
    const climb = makeClimb({
      grades: { french: '7a' },
      pitches: [
        {
          id: 'upper',
          parentId: climbUuid,
          pitchNumber: 10,
          grades: { french: '6b', yds: '5.10c' },
          type: { sport: true },
          length: 25,
          boltsCount: 8,
          description: 'Pull the roof.'
        },
        null,
        {
          id: 'lower',
          parentId: climbUuid,
          pitchNumber: 2,
          grades: { french: '5c' },
          type: { trad: true, sport: true, aid: false, __typename: 'ClimbType' },
          length: 30,
          boltsCount: 1,
          description: 'Follow the crack.'
        }
      ]
    })
    climb.parent.gradeContext = 'FR'
    mockedGetClimbByIdRSC.mockResolvedValueOnce(climb)
    render(await ClimbPage({ params: Promise.resolve({ slug: [climbUuid, 'middle-route'] }) }))

    expect(screen.getByRole('heading', { name: 'Pitches' })).toBeInTheDocument()
    const rows = within(screen.getByRole('region', { name: 'Pitches' })).getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    const lower = within(rows[0])
    expect(lower.getByRole('heading', { name: 'Pitch 2' })).toBeInTheDocument()
    expect(lower.getByText('5c')).toBeInTheDocument()
    expect(lower.getByRole('link', { name: 'trad' })).toBeInTheDocument()
    expect(lower.getByRole('link', { name: 'sport' })).toBeInTheDocument()
    expect(lower.getAllByRole('link')).toHaveLength(2)
    expect(lower.getByText('30m')).toBeInTheDocument()
    expect(lower.getByText('1 bolt')).toBeInTheDocument()
    expect(lower.getByText('Follow the crack.')).toBeInTheDocument()
    const upper = within(rows[1])
    expect(upper.getByRole('heading', { name: 'Pitch 10' })).toBeInTheDocument()
    expect(upper.getByText('6b')).toBeInTheDocument()
    expect(upper.getByRole('link', { name: 'sport' })).toBeInTheDocument()
    expect(upper.getByText('25m')).toBeInTheDocument()
    expect(upper.getByText('8 bolts')).toBeInTheDocument()
    expect(upper.getByText('Pull the roof.')).toBeInTheDocument()
    expect(screen.getByText('7a')).toBeInTheDocument()
    expect(screen.getByText('Classic line')).toBeInTheDocument()
  })

  it.each([
    { label: 'absent', pitches: undefined },
    { label: 'null', pitches: null },
    { label: 'empty', pitches: [] },
    { label: 'single', pitches: [{ id: 'one', pitchNumber: 1 }] },
    { label: 'single with a null entry', pitches: [null, { id: 'one', pitchNumber: 1 }] }
  ])('hides the pitch section for a $label pitch list', async ({ pitches }) => {
    mockedGetClimbByIdRSC.mockResolvedValueOnce(makeClimb({ pitches }))
    render(await ClimbPage({ params: Promise.resolve({ slug: [climbUuid, 'middle-route'] }) }))

    expect(screen.queryByRole('heading', { name: 'Pitches' })).not.toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.getByText('Classic line')).toBeInTheDocument()
  })

  it('omits unavailable pitch details and preserves a zero bolt count', async () => {
    const climb = makeClimb({
      pitches: [
        { id: 'one', pitchNumber: 1, grades: null, type: null, length: null, boltsCount: null, description: null },
        { id: 'two', pitchNumber: 2, grades: { yds: '' }, type: { trad: true }, length: -1, boltsCount: 0, description: '  ' }
      ]
    })
    mockedGetClimbByIdRSC.mockResolvedValueOnce(climb)
    render(await ClimbPage({ params: Promise.resolve({ slug: [climbUuid, 'middle-route'] }) }))

    const [first, second] = within(screen.getByRole('region', { name: 'Pitches' })).getAllByRole('listitem')
    expect(first).toHaveTextContent(/^Pitch 1$/)
    expect(within(second).getByText('0 bolts')).toBeInTheDocument()
    expect(within(second).getByRole('link', { name: 'trad' })).toBeInTheDocument()
    expect(second).not.toHaveTextContent(/-1m|5\.12a|UNKNOWN/)
  })

  it('renders bouldering climb data, upload CTA and fallback FA', async () => {
    const climb = makeClimb({
      media: [],
      length: -1,
      fa: null,
      authorMetadata: { createdAt: null, updatedAt: null },
      type: { bouldering: true, sport: false, trad: false }
    })
    const leftId = '33333333-3333-4333-8333-333333333333'
    climb.id = leftId
    climb.name = 'Left Route'
    climb.parent.climbs = [climb, { id: 'right-climb', metadata: { leftRightIndex: 1 } }]
    mockedGetClimbByIdRSC.mockResolvedValueOnce(climb)
    const element = await ClimbPage({ params: Promise.resolve({ slug: [leftId, 'left-route'] }) })
    render(element)

    expect(screen.getByTestId('upload-photo-cta')).toBeInTheDocument()
    expect(screen.getByText('FA Unknown')).toBeInTheDocument()
    expect(screen.queryByText(/m$/)).not.toBeInTheDocument()
    expect(screen.getByTestId('neighboring-nav')).toHaveAttribute('data-climbs', 'none,right-climb')
  })

  it('handles climb page slug redirects and missing climb', async () => {
    await expect(ClimbPage({ params: Promise.resolve({ slug: [climbUuid, 'wrong-route'] }) })).rejects.toThrow('NEXT_PERMANENT_REDIRECT')
    expect(mockedPermanentRedirect).toHaveBeenCalledWith(`/climb/${climbUuid}/middle-route`)

    mockedGetClimbByIdRSC.mockResolvedValueOnce(null)
    await expect(ClimbPage({ params: Promise.resolve({ slug: [climbUuid, 'middle-route'] }) })).rejects.toThrow('NEXT_NOT_FOUND')

    await expect(ClimbPage({ params: Promise.resolve({ slug: [climbUuid] }) })).rejects.toThrow('NEXT_PERMANENT_REDIRECT')
  })

  it('renders ClimbData with and without optional sections', () => {
    const { rerender } = render(
      <ClimbData
        {...makeClimb({
          safety: 'X',
          authorMetadata: { createdAt: 1, updatedAt: 2 },
          fa: 'Yamada'
        })}
        isBoulder={false}
        gradeContext={'US' as any}
      />
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Middle Route' })).toBeInTheDocument()
    expect(screen.getByTestId('grade-chip')).toHaveAttribute('data-safety', 'X')
    expect(screen.getByText('FA Yamada')).toBeInTheDocument()
    expect(screen.getByText('120m')).toBeInTheDocument()
    expect(screen.getByTestId('article-last-update')).toBeInTheDocument()

    rerender(
      <ClimbData
        {...makeClimb({
          fa: '',
          length: -1,
          authorMetadata: { createdAt: null, updatedAt: null }
        })}
        isBoulder
        gradeContext={'US' as any}
      />
    )
    expect(screen.getByText('FA Unknown')).toBeInTheDocument()
    expect(screen.queryByText(/120m/)).not.toBeInTheDocument()
    expect(screen.queryByTestId('article-last-update')).not.toBeInTheDocument()
  })

  it('generates user prebuild params and renders user home routes', async () => {
    const oldEnv = process.env.PREBUILD_PROFILES
    delete process.env.PREBUILD_PROFILES
    await expect(generateStaticParams()).resolves.toEqual([])
    process.env.PREBUILD_PROFILES = ' alice , bob '
    await expect(generateStaticParams()).resolves.toEqual([
      { slug: ['alice'] },
      { slug: ['bob'] }
    ])
    process.env.PREBUILD_PROFILES = oldEnv

    await expect(UserHomePage({ params: Promise.resolve({ slug: [] }) })).rejects.toThrow('NEXT_NOT_FOUND')
    await expect(UserHomePage({ params: Promise.resolve({ slug: ['alice', 'post-1'] }) })).rejects.toThrow('NEXT_REDIRECT')
    expect(mockedRedirect).toHaveBeenCalledWith('/p/alice/post-1')

    const element = await UserHomePage({ params: Promise.resolve({ slug: ['alice', 'post-1', 'gallery'] }) })
    render(element)
    expect(screen.getByTestId('public-profile')).toHaveAttribute('data-username', 'alice')
    expect(screen.getByTestId('dynamic-user-gallery')).toHaveAttribute('data-uid', 'alice')
    expect(screen.getByTestId('dynamic-user-gallery')).toHaveAttribute('data-post-id', 'post-1')

    mockedUseUserProfileCmd.mockReturnValueOnce({
      getUserPublicPage: jest.fn().mockRejectedValue(new Error('Profile not found'))
    })
    await expect(UserHomePage({ params: Promise.resolve({ slug: ['missing'] }) })).rejects.toThrow('NEXT_NOT_FOUND')

    mockedUseUserProfileCmd.mockReturnValueOnce({
      getUserPublicPage: jest.fn().mockRejectedValue(new Error('database down'))
    })
    await expect(UserHomePage({ params: Promise.resolve({ slug: ['broken'] }) })).rejects.toThrow('database down')
  })

  it('fetches area and climb gallery data with error handling', async () => {
    const area = makeArea()
    mockedGetAreaRSC.mockResolvedValueOnce({ area })
    const areaData = await fetchAreaGalleryData(areaUuid)
    expect(areaData).toMatchObject({
      type: 'area',
      uuid: areaUuid,
      name: 'Yosemite Valley',
      slug: 'yosemite-valley'
    })
    expect(areaData?.mediaList).toHaveLength(1)

    mockedGetAreaRSC.mockResolvedValueOnce({ area: null })
    await expect(fetchAreaGalleryData(areaUuid)).resolves.toBeNull()

    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    mockedGetAreaRSC.mockRejectedValueOnce(new Error('area error'))
    await expect(fetchAreaGalleryData(areaUuid)).resolves.toBeNull()
    expect(errorSpy).toHaveBeenCalledWith('Failed to fetch area gallery data:', expect.any(Error))

    const climb = makeClimb()
    mockedGetClimbByIdRSC.mockResolvedValueOnce(climb)
    const climbData = await fetchClimbGalleryData(climbUuid)
    expect(climbData).toMatchObject({
      type: 'climb',
      uuid: climbUuid,
      name: 'Middle Route',
      slug: 'middle-route'
    })
    expect(climbData?.mediaList).toHaveLength(1)

    mockedGetClimbByIdRSC.mockResolvedValueOnce(null)
    await expect(fetchClimbGalleryData(climbUuid)).resolves.toBeNull()

    mockedGetClimbByIdRSC.mockRejectedValueOnce(new Error('climb error'))
    await expect(fetchClimbGalleryData(climbUuid)).resolves.toBeNull()
    expect(errorSpy).toHaveBeenCalledWith('Failed to fetch climb gallery data:', expect.any(Error))

    mockedGetClimbByIdRSC.mockResolvedValueOnce(climb)
    await expect(fetchGalleryData(climbUuid, 'climb')).resolves.toMatchObject({ type: 'climb' })
    mockedGetAreaRSC.mockResolvedValueOnce({ area })
    await expect(fetchGalleryData(areaUuid)).resolves.toMatchObject({ type: 'area' })
    errorSpy.mockRestore()
  })

  it('decodes HTML entities in gallery names and slugs', async () => {
    mockedGetAreaRSC.mockResolvedValueOnce({ area: makeArea({ areaName: 'Yosemite &amp; Valley' }) })
    await expect(fetchAreaGalleryData(areaUuid)).resolves.toMatchObject({
      name: 'Yosemite & Valley',
      slug: 'yosemite-and-valley'
    })

    mockedGetClimbByIdRSC.mockResolvedValueOnce(makeClimb({ name: 'Climb &amp; Route' }))
    await expect(fetchClimbGalleryData(climbUuid)).resolves.toMatchObject({
      name: 'Climb & Route',
      slug: 'climb-and-route'
    })
  })

  it('downloads photos from absolute or CDN-relative URLs', async () => {
    const clickSpy = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await downloadPhoto('https://example.com/photo.jpg', 'photo.jpg')
    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(document.body.querySelector('a[download="photo.jpg"]')).toBeNull()

    const oldCdn = process.env.NEXT_PUBLIC_CDN_URL
    process.env.NEXT_PUBLIC_CDN_URL = 'https://cdn.test'
    await downloadPhoto('/p/abc.jpg', 'cdn-photo.jpg')
    expect(clickSpy).toHaveBeenCalledTimes(2)
    process.env.NEXT_PUBLIC_CDN_URL = oldCdn

    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    delete process.env.NEXT_PUBLIC_CDN_URL
    await downloadPhoto('/p/missing.jpg', 'missing.jpg')
    expect(errorSpy).toHaveBeenCalledWith('Failed to download photo:', expect.any(Error))
    errorSpy.mockRestore()
    clickSpy.mockRestore()
  })

  it('resolves photo data with neighboring photos and validates inputs', async () => {
    mockedGetAreaRSC.mockResolvedValue({
      area: makeArea({
        media: [makeMedia('p1'), makeMedia('p2'), makeMedia('p3')]
      })
    })

    await expect(usePhotoData(undefined as any, 'p1', 'area')).resolves.toBeNull()
    await expect(usePhotoData(areaUuid, 'p1', 'invalid' as any)).resolves.toBeNull()

    const middle = await usePhotoData(areaUuid, 'p2', 'area')
    expect(middle?.currentPhoto.id).toBe('p2')
    expect(middle?.currentIndex).toBe(1)
    expect(middle?.prevPhoto?.id).toBe('p1')
    expect(middle?.nextPhoto?.id).toBe('p3')
    expect(middle?.photos).toHaveLength(3)

    const first = await usePhotoData(areaUuid, 'p1', 'area')
    expect(first?.prevPhoto).toBeNull()
    expect(first?.nextPhoto?.id).toBe('p2')

    const last = await usePhotoData(areaUuid, 'p3', 'area')
    expect(last?.nextPhoto).toBeNull()
    expect(last?.prevPhoto?.id).toBe('p2')

    await expect(usePhotoData(areaUuid, 'missing', 'area')).resolves.toBeNull()
    mockedGetAreaRSC.mockResolvedValueOnce({ area: makeArea({ media: [] }) })
    await expect(usePhotoData(areaUuid, 'p1', 'area')).resolves.toBeNull()
    mockedGetAreaRSC.mockResolvedValueOnce({ area: null })
    await expect(usePhotoData(areaUuid, 'p1', 'area')).resolves.toBeNull()
  })

  it('renders gallery grid and metadata for area and climb galleries', async () => {
    expect(galleryRevalidate).toBe(3600)
    const media = [
      makeMedia('g1', { entityTags: [{ climbName: 'First Route' }] }),
      makeMedia('g2', { entityTags: [] })
    ]
    mockedGetAreaRSC.mockResolvedValue({
      area: makeArea({ media })
    })
    const element = await GalleryPage({
      params: Promise.resolve({ uuid: areaUuid }),
      searchParams: Promise.resolve({ type: 'area', photoId: 'g1' })
    })
    const { container } = render(element)

    expect(screen.getByRole('heading', { name: 'Yosemite Valley Gallery' })).toBeInTheDocument()
    expect(screen.getByText('2 photos')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Back to Yosemite Valley/ })).toHaveAttribute(
      'href',
      `/area/${areaUuid}/yosemite-valley`
    )
    expect(screen.getByTestId('gallery-modal-opener')).toHaveAttribute('data-photo-id', 'g1')
    expect(container.querySelector(`a[href="/gallery/${areaUuid}/modal/g1?type=area"]`)).toBeInTheDocument()
    expect(screen.getByAltText('Photo 2')).toBeInTheDocument()
    expect(container.querySelectorAll('a[href^="/gallery/"]')).toHaveLength(2)
    expect(screen.getByAltText('First Route')).toBeInTheDocument()

    mockedGetAreaRSC.mockResolvedValueOnce({
      area: makeArea({ media: [media[0]] })
    })
    const single = await GalleryPage({
      params: Promise.resolve({ uuid: areaUuid }),
      searchParams: Promise.resolve({})
    })
    const singleView = render(single)
    expect(singleView.getByText('1 photo')).toBeInTheDocument()

    const metadata = await generateGalleryMetadata({
      params: Promise.resolve({ uuid: areaUuid }),
      searchParams: Promise.resolve({ type: 'area' })
    })
    expect(metadata).toEqual({
      title: 'Yosemite Valley Gallery',
      description: 'Photo gallery for Yosemite Valley'
    })

    await expect(generateGalleryMetadata({
      params: Promise.resolve({ uuid: undefined as any }),
      searchParams: Promise.resolve({})
    })).resolves.toEqual({ title: 'Gallery' })

    mockedGetAreaRSC.mockResolvedValueOnce({ area: null })
    await expect(generateGalleryMetadata({
      params: Promise.resolve({ uuid: areaUuid }),
      searchParams: Promise.resolve({})
    })).resolves.toEqual({ title: 'Gallery Not Found' })
  })

  it('renders gallery empty states and notFound on missing uuid', async () => {
    mockedGetAreaRSC.mockResolvedValueOnce({ area: null })
    const notFoundElement = await GalleryPage({
      params: Promise.resolve({ uuid: areaUuid }),
      searchParams: Promise.resolve({})
    })
    const view = render(notFoundElement)
    expect(view.getByRole('heading', { name: 'No Photos Found' })).toBeInTheDocument()
    expect(view.getByText("This location doesn't have any photos yet.")).toBeInTheDocument()
    expect(view.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/')

    mockedGetAreaRSC.mockResolvedValueOnce({ area: makeArea({ media: [] }) })
    const emptyElement = await GalleryPage({
      params: Promise.resolve({ uuid: areaUuid }),
      searchParams: Promise.resolve({})
    })
    view.rerender(emptyElement)
    expect(view.getByText("This area doesn't have any photos yet.")).toBeInTheDocument()

    await expect(GalleryPage({
      params: Promise.resolve({ uuid: undefined as any }),
      searchParams: Promise.resolve({})
    })).rejects.toThrow('NEXT_NOT_FOUND')
  })

  it('renders photo detail page and handles missing photos', async () => {
    mockedGetAreaRSC.mockResolvedValue({
      area: makeArea({ media: [makeMedia('d1'), makeMedia('d2'), makeMedia('d3')] })
    })
    const element = await PhotoPage({
      params: Promise.resolve({ uuid: areaUuid, photoId: 'd2' }),
      searchParams: Promise.resolve({ type: 'area' })
    })
    render(element)
    expect(screen.getByTestId('photo-display')).toHaveAttribute('data-photo-id', 'd2')
    expect(screen.getByTestId('photo-display')).toHaveAttribute('data-index', '1')
    expect(screen.getByTestId('photo-display')).toHaveAttribute('data-total', '3')
    expect(screen.getByTestId('thumbnail-strip')).toHaveAttribute('data-count', '3')
    expect(screen.getByTestId('photo-nav-buttons')).toHaveAttribute('data-prev', 'd1')
    expect(screen.getByTestId('photo-nav-buttons')).toHaveAttribute('data-next', 'd3')
    expect(screen.getByRole('link', { name: /Back to Gallery/ })).toHaveAttribute(
      'href',
      `/gallery/${areaUuid}?type=area`
    )

    mockedGetAreaRSC.mockResolvedValueOnce({ area: null })
    await expect(PhotoPage({
      params: Promise.resolve({ uuid: areaUuid, photoId: 'missing' }),
      searchParams: Promise.resolve({})
    })).rejects.toThrow('NEXT_NOT_FOUND')
  })

  it('renders modal gallery route and returns null for missing photo data', async () => {
    mockedGetAreaRSC.mockResolvedValue({
      area: makeArea({ media: [makeMedia('m1'), makeMedia('m2'), makeMedia('m3')] })
    })
    const element = await Modal({
      params: Promise.resolve({ uuid: areaUuid, photoId: 'm2' }),
      searchParams: Promise.resolve({ type: 'area' })
    })
    render(element)
    expect(screen.getByRole('heading', { name: 'Yosemite Valley Gallery' })).toBeInTheDocument()
    expect(screen.getByText('3 photos')).toBeInTheDocument()
    expect(screen.getByTestId('modal-wrapper')).toHaveAttribute('data-current-index', '1')
    expect(screen.getByTestId('modal-wrapper')).toHaveAttribute('data-total', '3')
    expect(screen.getByTestId('modal-wrapper')).toHaveAttribute('data-prev', 'm1')
    expect(screen.getByTestId('modal-wrapper')).toHaveAttribute('data-next', 'm3')
    expect(screen.getByTestId('modal-wrapper')).toHaveAttribute('data-base-path', `/gallery/${areaUuid}/modal`)
    expect(screen.getByTestId('modal-image')).toHaveTextContent('m2')
    expect(screen.getByTestId('modal-sidebar')).toHaveTextContent('Yosemite Valley')

    mockedGetAreaRSC.mockResolvedValueOnce({ area: makeArea({ media: [makeMedia('m1')] }) })
    const missing = await Modal({
      params: Promise.resolve({ uuid: areaUuid, photoId: 'missing' }),
      searchParams: Promise.resolve({})
    })
    expect(missing).toBeNull()
  })
})
