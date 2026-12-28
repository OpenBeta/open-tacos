import { english } from '@/tests/translator'
import { render, screen } from '@testing-library/react'
import { areaSearchByName } from '../../../js/typesense/TypesenseClient'
import { searchAreas } from '../sources/AreaSource'

jest.mock('../../../js/typesense/TypesenseClient', () => ({
  areaSearchByName: jest.fn()
}))

const mockedAreaSearchByName = areaSearchByName as jest.Mock

describe('searchAreas', () => {
  const onSelect = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('creates an area autocomplete source that searches by query and latlng', async () => {
    const areas = [{ name: 'Yosemite', pathTokens: ['USA', 'California', 'Yosemite'] }]
    mockedAreaSearchByName.mockResolvedValue(areas)
    const searchQuery = { text: 'yose', data: { latlng: [37.7, -119.5] } }

    const source = await searchAreas(searchQuery as any, onSelect, english('Filters.noResults'))

    expect(source.sourceId).toBe('areaSearch')
    await expect(source.getItems?.({ query: 'yose' } as any)).resolves.toEqual(areas)
    expect(mockedAreaSearchByName).toHaveBeenCalledWith('yose', [37.7, -119.5])
    expect(source.getItemInputValue?.({ item: areas[0] } as any)).toBe('Yosemite')
  })

  it('renders area templates and handles selection', async () => {
    mockedAreaSearchByName.mockResolvedValue([])
    const source = await searchAreas({ text: '', data: { latlng: [0, 0] } } as any, onSelect, english('Filters.noResults'))
    const item = { name: 'Yosemite', pathTokens: ['USA', 'California'] }

    expect((source.templates?.noResults as any)?.()).toBe('No results')
    const template = (source.templates?.item as any)({ item })
    render(template)
    expect(screen.getByText('Yosemite')).toBeInTheDocument()
    expect(screen.getByText('California')).toBeInTheDocument()

    const refresh = jest.fn()
    ;(source.onSelect as any)({ item, refresh })
    expect(refresh).toHaveBeenCalled()
    expect(onSelect).toHaveBeenCalledWith(item)
  })

  it('handles missing onSelect callback safely', async () => {
    mockedAreaSearchByName.mockResolvedValue([])
    const source = await searchAreas({ text: '', data: { latlng: [0, 0] } } as any, undefined, english('Filters.noResults'))
    const refresh = jest.fn()

    expect(() => (source.onSelect as any)({ item: { name: 'Yosemite' }, refresh })).not.toThrow()
    expect(refresh).not.toHaveBeenCalled()
  })
})
