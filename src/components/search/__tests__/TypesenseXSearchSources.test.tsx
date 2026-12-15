import { multiSearch } from '../../../js/typesense/TypesenseClient'
import { EntityType } from '../../../js/types'
import { xsearchTypesense } from '../sources/TypesenseXSearchSources'

jest.mock('../../../js/typesense/TypesenseClient', () => ({
  multiSearch: jest.fn()
}))

const mockedMultiSearch = multiSearch as jest.Mock

const climb = {
  type: EntityType.climb,
  climbName: 'Red Rock Route',
  climbUUID: 'climb-uuid',
  fa: 'First Ascent'
}
const area = {
  type: EntityType.area,
  id: 'area-id',
  name: 'Red Rock Area',
  pathTokens: ['USA']
}
const crag = {
  type: EntityType.crag,
  id: 'crag-id',
  name: 'Red Rock Crag',
  pathTokens: ['USA']
}

describe('xsearchTypesense', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedMultiSearch.mockResolvedValue({
      climbs: [climb],
      areas: [area],
      fa: [climb]
    })
  })

  it('builds climb, area and FA sources when faSearch is enabled', async () => {
    const sources = await xsearchTypesense('red rock')

    expect(sources.map(source => source.sourceId)).toEqual(['Climbs', 'Areas', 'FA'])
    expect(sources[0].getItems?.({ query: 'red' } as any)).toEqual([climb])
    expect(sources[0].getItemInputValue?.({ item: climb } as any)).toBe('Red Rock Route')
    expect(sources[1].getItemInputValue?.({ item: area } as any)).toBe('Red Rock Area')
    expect(sources[2].getItemInputValue?.({ item: climb } as any)).toBe('First Ascent')
  })

  it('resolves entity urls for climbs, areas, crags and unknown types', async () => {
    const sources = await xsearchTypesense('red rock')
    const climbsSource = sources[0] as any
    const areasSource = sources[1] as any

    expect(climbsSource.getItemUrl({ item: climb })).toBe('/climb/climb-uuid')
    expect(areasSource.getItemUrl({ item: area })).toBe('/area/area-id/red-rock-area')
    expect(areasSource.getItemUrl({ item: crag })).toBe('/area/crag-id/red-rock-crag')
    expect(areasSource.getItemUrl({ item: { type: 'other' } })).toBeUndefined()
  })

  it('calls onSelect and closes the panel for climb and area selections', async () => {
    const onSelect = jest.fn()
    const sources = await xsearchTypesense('red rock', onSelect)

    const setIsOpen = jest.fn()
    ;(sources[0].onSelect as any)({ item: climb, setIsOpen, itemUrl: '/climb/x' })
    expect(setIsOpen).toHaveBeenCalledWith(false)
    expect(onSelect).toHaveBeenCalledWith(climb)

    setIsOpen.mockClear()
    onSelect.mockClear()
    ;(sources[1].onSelect as any)({ item: area, setIsOpen, itemUrl: '/area/x' })
    expect(setIsOpen).toHaveBeenCalledWith(false)
    expect(onSelect).toHaveBeenCalledWith(area)
  })

  it('omits the FA source when faSearch is false', async () => {
    const sources = await xsearchTypesense('red rock', undefined, false)

    expect(sources.map(source => source.sourceId)).toEqual(['Climbs', 'Areas'])
  })
})
