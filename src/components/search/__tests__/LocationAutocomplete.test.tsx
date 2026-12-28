import { screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { searchPoi } from '../sources/PoiSource2'
import LocationAutocompleteCore from '../LocationAutocomplete'

let mockAutocompleteProps: any

jest.mock('../Autocomplete', () => ({
  Autocomplete: (props: any) => {
    mockAutocompleteProps = props
    return <div data-testid='autocomplete' />
  }
}))

jest.mock('../sources/PoiSource2', () => ({
  searchPoi: jest.fn()
}))

const mockedSearchPoi = searchPoi as jest.Mock

describe('LocationAutocompleteCore', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockAutocompleteProps = undefined
  })

  it('renders Autocomplete and loads place sources with selection callbacks', async () => {
    const source = { sourceId: 'poiSearch' }
    mockedSearchPoi.mockResolvedValue(source)
    const onSelect = jest.fn()
    const onReset = jest.fn()
    const queryParams = { text: 'Paris', data: null }

    render(
      <LocationAutocompleteCore
        placeholder='Search a city'
        queryParams={queryParams}
        onSelect={onSelect}
        onReset={onReset}
      />
    )

    expect(screen.getByTestId('autocomplete')).toBeInTheDocument()
    expect(mockAutocompleteProps.isMobile).toBe(true)
    expect(mockAutocompleteProps.placeholder).toBe('Search a city')
    expect(mockAutocompleteProps.onReset).toBe(onReset)

    const sources = await mockAutocompleteProps.getSources({ query: 'Paris' })
    expect(sources).toEqual([source])
    expect(mockedSearchPoi).toHaveBeenCalledWith(onSelect, 'No results')
  })

  it('uses the default placeholder when none is supplied', () => {
    mockedSearchPoi.mockResolvedValue({ sourceId: 'poiSearch' })
    render(<LocationAutocompleteCore queryParams={{ text: '', data: null } as any} />)

    expect(mockAutocompleteProps.placeholder).toBe('A city or a well-known location')
  })
})
