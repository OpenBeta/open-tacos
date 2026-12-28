import { english } from '@/tests/translator'
import { render, screen } from '@testing-library/react'
import { geocoderLookup } from '../../../js/mapbox/MapboxClient'
import { searchPoi } from '../sources/PoiSource2'

jest.mock('../../../js/mapbox/MapboxClient', () => ({
  geocoderLookup: jest.fn()
}))

const mockedGeocoderLookup = geocoderLookup as jest.Mock

describe('PoiSource2 searchPoi', () => {
  const onSelect = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('builds an autocomplete source and transforms Mapbox features', async () => {
    mockedGeocoderLookup.mockResolvedValue([
      {
        id: 'place-1',
        text: 'Paris',
        place_name: 'Paris, France',
        center: [2.35, 48.85],
        place_type: ['place'],
        context: [{ short_code: 'FR' }],
        properties: {}
      },
      {
        id: 'country-1',
        text: 'United States',
        place_name: 'United States',
        center: [-100, 40],
        place_type: ['country'],
        context: [],
        properties: { short_code: 'US' }
      },
      {
        id: 'place-2',
        text: 'Unknown',
        place_name: 'Unknown Place',
        center: [0, 0],
        place_type: ['place'],
        context: [],
        properties: {}
      }
    ])

    const source = await searchPoi(onSelect, english('Filters.noResults'))

    expect(source.sourceId).toBe('poiSearch')
    const items = await source.getItems?.({ query: 'par' } as any)
    expect(mockedGeocoderLookup).toHaveBeenCalledWith('par')
    expect(items).toEqual([
      {
        text: 'Paris',
        id: 'place-1',
        place_name: 'Paris, France',
        center: [2.35, 48.85],
        countryCode: 'FR'
      },
      {
        text: 'United States',
        id: 'country-1',
        place_name: 'United States',
        center: [-100, 40],
        countryCode: 'US'
      },
      {
        text: 'Unknown',
        id: 'place-2',
        place_name: 'Unknown Place',
        center: [0, 0],
        countryCode: ''
      }
    ])
  })

  it('renders templates and triggers select/refresh callbacks', async () => {
    mockedGeocoderLookup.mockResolvedValue([])
    const source = await searchPoi(onSelect, english('Filters.noResults'))
    const item = { text: 'Paris', id: 'p1', place_name: 'Paris, France', center: [2.3, 48.8], countryCode: 'FR' }

    expect(source.getItemInputValue?.({ item } as any)).toBe('Paris, France')
    expect(source.templates?.noResults?.({ query: '' } as any)).toBe('No results')
    const template = source.templates?.item?.({ item } as any) as React.ReactElement<any>
    render(template)
    expect(screen.getByText('Paris, France')).toBeInTheDocument()

    const refresh = jest.fn()
    source.onSelect?.({ item, refresh } as any)
    expect(refresh).toHaveBeenCalled()
    expect(onSelect).toHaveBeenCalledWith(item)
  })
})
