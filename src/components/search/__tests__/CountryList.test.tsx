import { render, screen } from '@testing-library/react'
import CountryList from '../CountryList'

let mockAutocompleteProps: any

jest.mock('../Autocomplete', () => ({
  Autocomplete: (props: any) => {
    mockAutocompleteProps = props
    return <div data-testid='autocomplete' />
  }
}))

jest.mock('i18n-iso-countries', () => {
  const countries = {
    registerLocale: jest.fn(),
    getNames: jest.fn(() => ({
      US: 'United States',
      CA: 'Canada',
      FR: 'France'
    })),
    getSimpleAlpha3Code: jest.fn((name: string) => {
      const map: Record<string, string> = {
        'United States': 'USA',
        Canada: 'CAN',
        France: 'FRA'
      }
      return map[name] ?? ''
    })
  }
  return { __esModule: true, default: countries }
})

jest.mock('i18n-iso-countries/langs/en.json', () => ({
  __esModule: true,
  default: {}
}))

describe('CountryList', () => {
  beforeEach(() => {
    mockAutocompleteProps = undefined
  })

  it('wires Autocomplete with country search sources and selection callback', () => {
    const onSelect = jest.fn()

    render(<CountryList placeholder='Find country' onSelect={onSelect} />)

    expect(screen.getByTestId('autocomplete')).toBeInTheDocument()
    expect(mockAutocompleteProps.id).toBe('climb-tag-search')
    expect(mockAutocompleteProps.placeholder).toBe('Find country')
    expect(mockAutocompleteProps.forceFocus).toBe(true)

    const sources = mockAutocompleteProps.getSources({ query: 'united' })
    expect(sources).toHaveLength(1)
    const source = sources[0]
    expect(source.sourceId).toBe('countrySuggestions')

    const results = source.getItems()
    expect(results[0].item).toBe('United States')
    expect(source.getItemInputValue({ item: results[0] })).toBe('United States')
    expect(source.templates.noResults()).toBe('no results')

    source.onSelect({ item: { item: 'United States' } })
    expect(onSelect).toHaveBeenCalledWith({
      official: 'United States',
      isoCode: 'USA'
    })

    const template = source.templates.item({ item: { item: 'Canada' } })
    const { getByText } = render(template)
    expect(getByText('Canada')).toBeInTheDocument()
  })

  it('does not throw when onSelect is omitted', () => {
    render(<CountryList />)
    const sources = mockAutocompleteProps.getSources({ query: 'canada' })
    const source = sources[0]

    expect(() => source.onSelect({ item: { item: 'Canada' } })).not.toThrow()
  })
})
