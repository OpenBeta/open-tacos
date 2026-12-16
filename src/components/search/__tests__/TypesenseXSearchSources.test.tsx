import { multiSearch } from '../../../js/typesense/TypesenseClient'
import { EntityType } from '../../../js/types'
import { entityToUrl, xsearchTypesense } from '../sources/TypesenseXSearchSources'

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
    const sources = await xsearchTypesense('red rock', jest.fn())

    expect(sources.map(source => source.sourceId)).toEqual(['Climbs', 'Areas', 'FA'])
    expect(sources[0].getItems?.({ query: 'red' } as any)).toEqual([climb])
    expect(sources[0].getItemInputValue?.({ item: climb } as any)).toBe('Red Rock Route')
    expect(sources[1].getItemInputValue?.({ item: area } as any)).toBe('Red Rock Area')
    expect(sources[2].getItemInputValue?.({ item: climb } as any)).toBe('First Ascent')
  })

  it('does not provide item urls, so autocomplete never navigates with a full page load', async () => {
    const sources = await xsearchTypesense('red rock', jest.fn())

    sources.forEach(source => expect(source.getItemUrl).toBeUndefined())
  })

  it('calls onSelect and closes the panel for climb, area and FA selections', async () => {
    const onSelect = jest.fn()
    const sources = await xsearchTypesense('red rock', onSelect)
    const setIsOpen = jest.fn()

    ;(sources[0].onSelect as any)({ item: climb, setIsOpen })
    expect(setIsOpen).toHaveBeenCalledWith(false)
    expect(onSelect).toHaveBeenCalledWith(climb)

    setIsOpen.mockClear()
    onSelect.mockClear()
    ;(sources[1].onSelect as any)({ item: area, setIsOpen })
    expect(setIsOpen).toHaveBeenCalledWith(false)
    expect(onSelect).toHaveBeenCalledWith(area)

    setIsOpen.mockClear()
    onSelect.mockClear()
    ;(sources[2].onSelect as any)({ item: climb, setIsOpen })
    expect(setIsOpen).toHaveBeenCalledWith(false)
    expect(onSelect).toHaveBeenCalledWith(climb)
  })

  it('omits the FA source when faSearch is false', async () => {
    const sources = await xsearchTypesense('red rock', jest.fn(), false)

    expect(sources.map(source => source.sourceId)).toEqual(['Climbs', 'Areas'])
  })
})

describe('entityToUrl', () => {
  it('resolves urls for climbs, areas, crags and unknown types', () => {
    expect(entityToUrl(climb as any)).toBe('/climb/climb-uuid')
    expect(entityToUrl(area as any)).toBe('/area/area-id/red-rock-area')
    expect(entityToUrl(crag as any)).toBe('/area/crag-id/red-rock-crag')
    expect(entityToUrl({ type: 'other' } as any)).toBeUndefined()
  })
})
