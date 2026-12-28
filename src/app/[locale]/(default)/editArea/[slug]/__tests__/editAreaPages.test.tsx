import { screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { notFound, redirect, usePathname } from 'next/navigation'
import { getAreaForEdit } from '../../../../../../js/graphql/getAreaRSC'
import AreaEditPage, { dynamic as generalPageDynamic, fetchCache as generalFetchCache, generateMetadata, getPageDataForEdit } from '../general/page'
import EditAreaIndexPage, { dynamic as indexPageDynamic } from '../page'
import EditAreaDashboardLayout, { dynamic as layoutDynamic } from '../layout'
import EditAreaLoading from '../loading'
import { SidebarNav } from '../components/SidebarNav'
import { AreaAttributesPanel } from '../components/AreaAttributesPanel'

jest.mock('next/navigation', () => ({
  notFound: jest.fn(),
  redirect: jest.fn(),
  usePathname: jest.fn()
}))
jest.mock('../../../../../../js/graphql/getAreaRSC', () => ({
  getAreaForEdit: jest.fn()
}))
jest.mock('../../../../../../components/breadcrumbs/AreaCrumbs', () => ({
  AreaCrumbs: ({ pathTokens, ancestors, editMode }: any) => (
    <div data-testid='area-crumbs' data-edit={String(editMode)}>
      {pathTokens.join('/')}|{ancestors.join(',')}
    </div>
  )
}))
jest.mock('../general/components/AreaItem', () => ({
  EntityIcon: ({ type, withLabel }: { type: string, withLabel?: boolean }) => (
    <span data-testid={`entity-icon-${type}`}>{withLabel === false ? '' : type}</span>
  )
}))
jest.mock('../general/components/AreaNameForm', () => ({
  AreaNameForm: ({ initialValue, uuid }: any) => (
    <div data-testid='area-name-form' data-uuid={uuid} data-value={initialValue} />
  )
}))
jest.mock('../general/components/AreaDescriptionForm', () => ({
  AreaDescriptionForm: ({ initialValue, uuid }: any) => (
    <div data-testid='area-description-form' data-uuid={uuid} data-value={initialValue} />
  )
}))
jest.mock('../general/components/AreaLocationForm', () => ({
  AreaLocationForm: ({ initialValue, uuid }: any) => (
    <div data-testid='area-location-form' data-uuid={uuid} data-value={initialValue} />
  )
}))
jest.mock('../general/components/AreaLatLngForm', () => ({
  AreaLatLngForm: ({ initLat, initLng, uuid, isLeaf, areaName }: any) => (
    <div
      data-testid='area-latlng-form'
      data-uuid={uuid}
      data-lat={String(initLat)}
      data-lng={String(initLng)}
      data-leaf={String(isLeaf)}
      data-name={areaName}
    />
  )
}))
jest.mock('../general/components/AddAreaForm', () => ({
  AddAreaForm: ({ area }: any) => <div data-testid='add-area-form' data-uuid={area.uuid} />
}))
jest.mock('../general/components/AreaTypeForm', () => ({
  AreaTypeForm: ({ area }: any) => <div data-testid='area-type-form' data-uuid={area.uuid} />
}))
jest.mock('../general/components/AreaList', () => ({
  AreaListForm: ({ areaName, uuid, pathTokens, ancestors, areas }: any) => (
    <div
      data-testid='area-list-form'
      data-name={areaName}
      data-uuid={uuid}
      data-paths={pathTokens.join('/')}
      data-ancestors={ancestors.join(',')}
      data-count={String(areas.length)}
    />
  ),
  AreaList: () => <div />
}))

const mockedNotFound = notFound as unknown as jest.Mock
const mockedRedirect = redirect as unknown as jest.Mock
const mockedUsePathname = usePathname as unknown as jest.Mock
const mockedGetAreaForEdit = getAreaForEdit as unknown as jest.Mock

const validUuid = '11111111-1111-4111-8111-111111111111'

function makeArea (overrides: any = {}): any {
  return {
    uuid: validUuid,
    areaName: 'Yosemite Valley',
    ancestors: ['USA', 'California'],
    pathTokens: ['USA', 'California', 'Yosemite Valley'],
    children: [],
    climbs: [],
    content: { description: 'A beautiful valley', areaLocation: 'California' },
    metadata: { lat: 37.8, lng: -119.5, leaf: true, isBoulder: false },
    ...overrides
  }
}

describe('edit area route shell and pages', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedNotFound.mockImplementation(() => {
      throw new Error('NEXT_NOT_FOUND')
    })
    mockedRedirect.mockReturnValue(undefined)
    mockedUsePathname.mockReturnValue(`/editArea/${validUuid}/general`)
    mockedGetAreaForEdit.mockResolvedValue({ area: makeArea() })
  })

  it('renders edit-area layout and metadata with leaf area details', async () => {
    expect(layoutDynamic).toBe('force-dynamic')
    const area = makeArea({ climbs: [{ id: 'c1' }, { id: 'c2' }, { id: 'c3' }] })
    mockedGetAreaForEdit.mockResolvedValueOnce({ area })
    const element = await EditAreaDashboardLayout({
      children: <div data-testid='child-page'>Child</div>,
      params: Promise.resolve({ slug: validUuid })
    })
    render(element)

    expect(screen.getByText('Edit area')).toBeInTheDocument()
    const returnLink = screen.getByRole('link', { name: /Return to public version/ })
    expect(returnLink).toHaveAttribute('href', `/area/${validUuid}/yosemite-valley`)
    expect(screen.getByTestId('child-page')).toBeInTheDocument()
    expect(screen.getByTestId('area-crumbs')).toHaveAttribute('data-edit', 'true')
    expect(screen.getByTestId('area-crumbs')).toHaveTextContent('USA/California/Yosemite Valley|USA,California')

    expect(screen.getByRole('link', { name: /General/ })).toHaveAttribute('href', `/editArea/${validUuid}/general`)
    expect(screen.getByRole('link', { name: /Manage climbs/ })).toHaveAttribute('href', `/editArea/${validUuid}/manageClimbs`)
    expect(screen.getByRole('link', { name: /Manage areas/ })).toHaveAttribute('href', `/editArea/${validUuid}/manageAreas`)
    expect(screen.getByRole('link', { name: /Manage topos/ })).toHaveAttribute('href', `/editArea/${validUuid}/manageTopos`)

    expect(screen.getByRole('button', { name: /Add areas/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Add climbs/ })).toBeEnabled()
    expect(screen.getByText('Area attributes')).toBeInTheDocument()
    expect(screen.getByText('Crag').parentElement).toHaveTextContent('YES')
    expect(screen.getByText('Boulder').parentElement).toHaveTextContent('NO')
    expect(screen.getByText('Climbs').parentElement).toHaveTextContent('3')
  })

  it('renders non-leaf area attributes and sidebar permissions', async () => {
    const area = makeArea({
      metadata: { lat: 37.8, lng: -119.5, leaf: false, isBoulder: false },
      children: [{ uuid: 'child-1' }, { uuid: 'child-2' }],
      climbs: [{ id: 'c1' }]
    })
    mockedGetAreaForEdit.mockResolvedValueOnce({ area })
    const element = await EditAreaDashboardLayout({
      children: <div data-testid='child-page'>Child</div>,
      params: Promise.resolve({ slug: validUuid })
    })
    render(element)

    expect(screen.getByRole('button', { name: /Add areas/ })).toBeEnabled()
    expect(screen.getByRole('button', { name: /Add climbs/ })).toBeDisabled()
    expect(screen.getByText('Crag').parentElement).toHaveTextContent('NO')
    expect(screen.getByText('Child areas').parentElement).toHaveTextContent('2')
    expect(screen.getByText('Can add child areas?').parentElement).toHaveTextContent('YES')
    expect(screen.getByText('Can add climbs?').parentElement).toHaveTextContent('NO')
  })

  it('returns an empty layout div when page data is missing without throwing', async () => {
    mockedGetAreaForEdit.mockResolvedValueOnce(null)
    mockedNotFound.mockImplementationOnce(() => undefined as never)
    const element = await EditAreaDashboardLayout({
      children: <div />,
      params: Promise.resolve({ slug: validUuid })
    })
    const { container } = render(element)
    expect(container.firstChild).toBeEmptyDOMElement()
  })

  it('serves area edit index redirects and notFound', async () => {
    expect(indexPageDynamic).toBe('force-dynamic')
    await EditAreaIndexPage({ params: Promise.resolve({ slug: 'slug-1' }) })
    expect(mockedRedirect).toHaveBeenCalledWith('/editArea/slug-1/general')

    await expect(EditAreaIndexPage({ params: Promise.resolve({ slug: null as any }) })).rejects.toThrow('NEXT_NOT_FOUND')
    expect(mockedNotFound).toHaveBeenCalled()
  })

  it('renders loading skeleton cards', () => {
    const { container } = render(<EditAreaLoading />)
    expect(container.querySelector('#loading')).toBeInTheDocument()
    expect(container.querySelectorAll('.card')).toHaveLength(3)
  })

  it('highlights active sidebar path and renders area attributes panel', () => {
    const { rerender } = render(
      <SidebarNav
        slug='area-1'
        canAddAreas
        canAddClimbs={false}
        areaCount={2}
        climbCount={4}
        isLeaf={false}
        isBoulder={false}
      />
    )
    expect(screen.getByRole('link', { name: /General/ })).toHaveClass('font-bold', 'pointer-events-none')
    expect(screen.getByRole('link', { name: /Manage climbs/ })).toHaveClass('font-base')
    expect(screen.getByRole('button', { name: /Add areas/ })).toBeEnabled()
    expect(screen.getByRole('button', { name: /Add climbs/ })).toBeDisabled()
    expect(screen.getByRole('link', { name: /Add areas/ })).toHaveAttribute(
      'href',
      '/editArea/area-1/general#addArea'
    )

    mockedUsePathname.mockReturnValue('/editArea/area-1/manageClimbs')
    rerender(
      <SidebarNav
        slug='area-1'
        canAddAreas={false}
        canAddClimbs
        areaCount={0}
        climbCount={0}
        isLeaf
        isBoulder={false}
      />
    )
    expect(screen.getByRole('link', { name: /Manage climbs/ })).toHaveClass('font-bold', 'pointer-events-none')
    expect(screen.getByRole('link', { name: /General/ })).toHaveClass('font-base')

    rerender(
      <AreaAttributesPanel
        canAddAreas={false}
        canAddClimbs
        areaCount={0}
        climbCount={0}
        isLeaf
        isBoulder
      />
    )
    expect(screen.getByTestId('entity-icon-boulder')).toBeInTheDocument()
    expect(screen.getByText('Crag').parentElement).toHaveTextContent('YES')
    expect(screen.getByText('Boulder').parentElement).toHaveTextContent('YES')
  })

  it('renders general edit page forms for a leaf crag', async () => {
    expect(generalPageDynamic).toBe('force-dynamic')
    expect(generalFetchCache).toBe('force-no-store')
    const area = makeArea({ climbs: [{ id: 'c1' }] })
    mockedGetAreaForEdit.mockResolvedValueOnce({ area })

    const element = await AreaEditPage({ params: Promise.resolve({ slug: validUuid }) })
    render(element)

    expect(screen.getByTestId('area-name-form')).toHaveAttribute('data-uuid', validUuid)
    expect(screen.getByTestId('area-name-form')).toHaveAttribute('data-value', 'Yosemite Valley')
    expect(screen.getByTestId('area-description-form')).toHaveAttribute('data-value', 'A beautiful valley')
    expect(screen.getByTestId('area-location-form')).toHaveAttribute('data-value', 'California')
    expect(screen.getByTestId('area-latlng-form')).toHaveAttribute('data-leaf', 'true')
    expect(screen.getByTestId('area-latlng-form')).toHaveAttribute('data-lat', '37.8')
    expect(screen.getByTestId('area-latlng-form')).toHaveAttribute('data-name', 'Yosemite Valley')
    expect(screen.getByTestId('add-area-form')).toHaveAttribute('data-uuid', validUuid)
    expect(screen.getByTestId('area-type-form')).toBeInTheDocument()
    expect(screen.queryByTestId('area-list-form')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Manage climbs page/ })).toHaveAttribute(
      'href',
      `/editArea/${validUuid}/manageClimbs`
    )
  })

  it('renders general edit page with area list for non-leaf areas', async () => {
    const area = makeArea({
      metadata: { lat: 37.8, lng: -119.5, leaf: false, isBoulder: false },
      children: [{ uuid: 'child-1' }, { uuid: 'child-2' }]
    })
    mockedGetAreaForEdit.mockResolvedValueOnce({ area })

    const element = await AreaEditPage({ params: Promise.resolve({ slug: validUuid }) })
    render(element)

    expect(screen.queryByTestId('area-location-form')).not.toBeInTheDocument()
    const list = screen.getByTestId('area-list-form')
    expect(list).toHaveAttribute('data-count', '2')
    expect(list).toHaveAttribute('data-paths', 'USA/California/Yosemite Valley')
    expect(list).toHaveAttribute('data-ancestors', 'USA,California')
    expect(screen.getByText(/This area contains subareas/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Manage climbs page/ })).not.toBeInTheDocument()
  })

  it('generates edit page metadata and validates page slugs', async () => {
    await expect(generateMetadata({ params: Promise.resolve({ slug: validUuid }) })).resolves.toEqual({
      title: 'Editing area Yosemite Valley'
    })
    expect(mockedGetAreaForEdit).toHaveBeenCalledWith(validUuid)

    mockedNotFound.mockImplementationOnce(() => undefined as never)
    mockedGetAreaForEdit.mockResolvedValueOnce(null)
    await expect(generateMetadata({ params: Promise.resolve({ slug: validUuid }) })).resolves.toEqual({})

    mockedNotFound.mockImplementationOnce(() => undefined as never)
    mockedGetAreaForEdit.mockResolvedValueOnce({ area: null })
    await expect(generateMetadata({ params: Promise.resolve({ slug: validUuid }) })).resolves.toEqual({})

    await expect(getPageDataForEdit('not-a-uuid')).rejects.toThrow('NEXT_NOT_FOUND')
    await expect(getPageDataForEdit(null as any)).rejects.toThrow('NEXT_NOT_FOUND')
    await expect(getPageDataForEdit(validUuid)).resolves.toEqual({ area: makeArea() })

    mockedGetAreaForEdit.mockResolvedValueOnce(null)
    await expect(getPageDataForEdit(validUuid)).rejects.toThrow('NEXT_NOT_FOUND')

    mockedGetAreaForEdit.mockResolvedValueOnce({ area: null })
    await expect(getPageDataForEdit(validUuid)).rejects.toThrow('NEXT_NOT_FOUND')

    mockedGetAreaForEdit.mockRejectedValueOnce(new Error('API timeout'))
    await expect(generateMetadata({ params: Promise.resolve({ slug: validUuid }) })).resolves.toEqual({})

    mockedGetAreaForEdit.mockRejectedValueOnce(new Error('API timeout'))
    await expect(getPageDataForEdit(validUuid)).rejects.toThrow('API timeout')
  })
})
