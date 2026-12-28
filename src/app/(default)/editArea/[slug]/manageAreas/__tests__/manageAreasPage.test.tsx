import { render, screen } from '@testing-library/react'
import ManageAreasPage, {
  dynamic as manageAreasDynamic,
  fetchCache as manageAreasFetchCache,
  generateMetadata
} from '../page'
import { getPageDataForEdit } from '../../general/page'

jest.mock('../../general/page', () => ({
  getPageDataForEdit: jest.fn()
}))
jest.mock('../components/sorting/SortAreasForm', () => ({
  SortAreasForm: ({ parentAreaId, areas, canEdit }: any) => (
    <div
      data-testid='sort-areas-form'
      data-parent-id={parentAreaId}
      data-area-count={String(areas.length)}
      data-can-edit={String(canEdit)}
    />
  )
}))

const mockedGetPageDataForEdit = getPageDataForEdit as jest.Mock

describe('manageAreas page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('exports route config and generates metadata', async () => {
    expect(manageAreasDynamic).toBe('force-dynamic')
    expect(manageAreasFetchCache).toBe('force-no-store')

    mockedGetPageDataForEdit.mockResolvedValueOnce({ area: { areaName: 'Yosemite' } })
    await expect(generateMetadata({ params: Promise.resolve({ slug: 'slug-1' }) })).resolves.toEqual({
      title: 'Manage child areas in Yosemite'
    })
    expect(mockedGetPageDataForEdit).toHaveBeenCalledWith('slug-1')

    mockedGetPageDataForEdit.mockResolvedValueOnce(null)
    await expect(generateMetadata({ params: Promise.resolve({ slug: 'slug-2' }) })).resolves.toEqual({})

    mockedGetPageDataForEdit.mockResolvedValueOnce({ area: null })
    await expect(generateMetadata({ params: Promise.resolve({ slug: 'slug-3' }) })).resolves.toEqual({})

    mockedGetPageDataForEdit.mockRejectedValueOnce(new Error('API timeout'))
    await expect(generateMetadata({ params: Promise.resolve({ slug: 'slug-4' }) })).resolves.toEqual({})
  })

  it('renders sort areas form for non-leaf and leaf areas', async () => {
    mockedGetPageDataForEdit.mockResolvedValueOnce({
      area: {
        uuid: 'area-1',
        metadata: { leaf: false },
        children: [{ uuid: 'child-1' }, { uuid: 'child-2' }]
      }
    })
    const element = await ManageAreasPage({ params: Promise.resolve({ slug: 'area-1' }) })
    const { container, unmount } = render(element)
    expect(container.querySelector('#sortChildAreas')).toBeInTheDocument()
    expect(mockedGetPageDataForEdit).toHaveBeenCalledWith('area-1')
    const form = screen.getByTestId('sort-areas-form')
    expect(form).toHaveAttribute('data-parent-id', 'area-1')
    expect(form).toHaveAttribute('data-area-count', '2')
    expect(form).toHaveAttribute('data-can-edit', 'true')
    unmount()

    mockedGetPageDataForEdit.mockResolvedValueOnce({
      area: {
        uuid: 'leaf-1',
        metadata: { leaf: true },
        children: []
      }
    })
    const leafElement = await ManageAreasPage({ params: Promise.resolve({ slug: 'leaf-1' }) })
    render(leafElement)
    expect(screen.getByTestId('sort-areas-form')).toHaveAttribute('data-parent-id', 'leaf-1')
    expect(screen.getByTestId('sort-areas-form')).toHaveAttribute('data-can-edit', 'false')
  })

  it('returns an empty element when page data or area is missing', async () => {
    mockedGetPageDataForEdit.mockResolvedValueOnce(null)
    await expect(ManageAreasPage({ params: Promise.resolve({ slug: 'missing' }) })).resolves.toEqual({})

    mockedGetPageDataForEdit.mockResolvedValueOnce({ area: null })
    await expect(ManageAreasPage({ params: Promise.resolve({ slug: 'missing' }) })).resolves.toEqual({})
  })
})
