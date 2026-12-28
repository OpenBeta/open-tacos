import { screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import CountryList from '../CountryList'

let mockAutocompleteProps: any

jest.mock('../Autocomplete', () => ({
  Autocomplete: (props: any) => {
    mockAutocompleteProps = props
    return <div data-testid='autocomplete' />
  }
}))

describe('CountryList', () => {
  beforeEach(() => {
    mockAutocompleteProps = undefined
  })

  it('looks up localized countries by their ISO code', () => {
    const onSelect = jest.fn()
    render(<CountryList onSelect={onSelect} />, 'es')
    const [source] = mockAutocompleteProps.getSources({ query: 'Alemania' })
    const [item] = source.getItems()
    expect(item.item).toBe('Alemania')
    source.onSelect({ item })
    expect(onSelect).toHaveBeenCalledWith({ official: 'Alemania', isoCode: 'DEU' })
  })

  it('wires Autocomplete with country search sources and selection callback', () => {
    const onSelect = jest.fn()

    render(<CountryList placeholder='Find country' onSelect={onSelect} />)

    expect(screen.getByTestId('autocomplete')).toBeInTheDocument()
    expect(mockAutocompleteProps.id).toBe('climb-tag-search')
    expect(mockAutocompleteProps.placeholder).toBe('Find country')
    expect(mockAutocompleteProps.forceFocus).toBe(true)

    const sources = mockAutocompleteProps.getSources({ query: 'united states of america' })
    expect(sources).toHaveLength(1)
    const source = sources[0]
    expect(source.sourceId).toBe('countrySuggestions')

    const results = source.getItems()
    expect(results[0].item).toBe('United States of America')
    expect(source.getItemInputValue({ item: results[0] })).toBe('United States of America')
    expect(source.templates.noResults()).toBe('No results')

    source.onSelect({ item: { item: 'United States of America' } })
    expect(onSelect).toHaveBeenCalledWith({
      official: 'United States of America',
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
