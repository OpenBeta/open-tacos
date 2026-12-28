import { render, screen } from '@testing-library/react'
import AddClimbsPage, { dynamic as manageClimbsDynamic, fetchCache as manageClimbsFetchCache, generateMetadata } from '../page'
import { getPageDataForEdit } from '../../general/page'

jest.mock('../../general/page', () => ({
  getPageDataForEdit: jest.fn()
}))
jest.mock('../components/AddClimbsForm', () => ({
  AddClimbsForm: ({ parentAreaName, parentAreaUuid, gradeContext, canAddClimbs }: any) => (
    <div
      data-testid='add-climbs-form'
      data-parent-name={parentAreaName}
      data-parent-uuid={parentAreaUuid}
      data-grade-context={gradeContext}
      data-can-add={String(canAddClimbs)}
    />
  )
}))
jest.mock('../components/sorting/SortClimbsForm', () => ({
  SortClimbsForm: ({ parentAreaId, climbs, gradeContext, canSortClimbs }: any) => (
    <div
      data-testid='sort-climbs-form'
      data-parent-id={parentAreaId}
      data-climb-count={String(climbs.length)}
      data-grade-context={gradeContext}
      data-can-sort={String(canSortClimbs)}
    />
  )
}))
jest.mock('../../../../area/[[...slug]]/sections/ClimbListSection', () => ({
  ClimbListSection: ({ area, editMode }: any) => (
    <div
      data-testid='climb-list-section'
      data-area-name={area.areaName}
      data-edit-mode={String(editMode)}
    />
  )
}))

const mockedGetPageDataForEdit = getPageDataForEdit as jest.Mock

function makeArea (overrides: any = {}): any {
  return {
    uuid: 'area-1',
    areaName: 'Yosemite',
    gradeContext: 'US',
    climbs: [{ id: 'c1' }, { id: 'c2' }],
    children: [],
    metadata: { leaf: true, isBoulder: false },
    ...overrides
  }
}

describe('manageClimbs page', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('exports route config and generates metadata', async () => {
    expect(manageClimbsDynamic).toBe('force-dynamic')
    expect(manageClimbsFetchCache).toBe('force-no-store')

    mockedGetPageDataForEdit.mockResolvedValueOnce({ area: { areaName: 'Yosemite' } })
    await expect(generateMetadata({ params: Promise.resolve({ slug: 'slug-1' }) })).resolves.toEqual({
      title: 'Manage climbs in area Yosemite'
    })
    expect(mockedGetPageDataForEdit).toHaveBeenCalledWith('slug-1')

    mockedGetPageDataForEdit.mockResolvedValueOnce(null)
    await expect(generateMetadata({ params: Promise.resolve({ slug: 'slug-2' }) })).resolves.toEqual({})

    mockedGetPageDataForEdit.mockResolvedValueOnce({ area: null })
    await expect(generateMetadata({ params: Promise.resolve({ slug: 'slug-3' }) })).resolves.toEqual({})

    mockedGetPageDataForEdit.mockRejectedValueOnce(new Error('API timeout'))
    await expect(generateMetadata({ params: Promise.resolve({ slug: 'slug-4' }) })).resolves.toEqual({})
  })

  it('renders sort, climb list and add climb sections for leaf areas', async () => {
    mockedGetPageDataForEdit.mockResolvedValueOnce({ area: makeArea() })
    const element = await AddClimbsPage({ params: Promise.resolve({ slug: 'area-1' }) })
    const { container } = render(element)

    expect(container.querySelector('#leftToRight')).toBeInTheDocument()
    expect(container.querySelector('#climbList')).toBeInTheDocument()
    expect(container.querySelector('#addClimbs')).toBeInTheDocument()
    expect(mockedGetPageDataForEdit).toHaveBeenCalledWith('area-1')

    const sortForm = screen.getByTestId('sort-climbs-form')
    expect(sortForm).toHaveAttribute('data-parent-id', 'area-1')
    expect(sortForm).toHaveAttribute('data-climb-count', '2')
    expect(sortForm).toHaveAttribute('data-grade-context', 'US')
    expect(sortForm).toHaveAttribute('data-can-sort', 'true')

    expect(screen.getByTestId('climb-list-section')).toHaveAttribute('data-area-name', 'Yosemite')
    expect(screen.getByTestId('climb-list-section')).toHaveAttribute('data-edit-mode', 'true')

    const addForm = screen.getByTestId('add-climbs-form')
    expect(addForm).toHaveAttribute('data-parent-name', 'Yosemite')
    expect(addForm).toHaveAttribute('data-parent-uuid', 'area-1')
    expect(addForm).toHaveAttribute('data-grade-context', 'US')
    expect(addForm).toHaveAttribute('data-can-add', 'true')
  })

  it('enables sorting and adding for boulders and disables them for non-leaf areas', async () => {
    mockedGetPageDataForEdit.mockResolvedValueOnce({
      area: makeArea({
        metadata: { leaf: false, isBoulder: true },
        climbs: []
      })
    })
    const boulderElement = await AddClimbsPage({ params: Promise.resolve({ slug: 'boulder-1' }) })
    const { unmount } = render(boulderElement)
    expect(screen.getByTestId('sort-climbs-form')).toHaveAttribute('data-can-sort', 'true')
    expect(screen.getByTestId('add-climbs-form')).toHaveAttribute('data-can-add', 'true')
    expect(screen.getByTestId('climb-list-section')).toBeInTheDocument()
    unmount()

    mockedGetPageDataForEdit.mockResolvedValueOnce({
      area: makeArea({
        metadata: { leaf: false, isBoulder: false },
        climbs: [{ id: 'c1' }]
      })
    })
    const nonLeafElement = await AddClimbsPage({ params: Promise.resolve({ slug: 'area-2' }) })
    render(nonLeafElement)
    expect(screen.getByTestId('sort-climbs-form')).toHaveAttribute('data-can-sort', 'false')
    expect(screen.getByTestId('add-climbs-form')).toHaveAttribute('data-can-add', 'false')
  })

  it('returns an empty element when page data or area is missing', async () => {
    mockedGetPageDataForEdit.mockResolvedValueOnce(null)
    await expect(AddClimbsPage({ params: Promise.resolve({ slug: 'missing' }) })).resolves.toEqual({})

    mockedGetPageDataForEdit.mockResolvedValueOnce({ area: null })
    await expect(AddClimbsPage({ params: Promise.resolve({ slug: 'missing-area' }) })).resolves.toEqual({})
  })
})
