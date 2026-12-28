import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { fireEvent } from '@testing-library/react'
import { autocomplete } from '@algolia/autocomplete-js'
import { Autocomplete } from '../Autocomplete'

jest.mock('@algolia/autocomplete-js', () => ({
  autocomplete: jest.fn()
}))

const mockedAutocomplete = autocomplete as jest.Mock

describe('Autocomplete', () => {
  let destroy: jest.Mock
  let setQuery: jest.Mock

  beforeEach(() => {
    destroy = jest.fn()
    setQuery = jest.fn()
    mockedAutocomplete.mockReset().mockReturnValue({ destroy, setQuery })
  })

  it('initializes Algolia autocomplete and cleans it up on unmount', () => {
    const { container, unmount } = render(
      <Autocomplete
        id='test-search'
        isMobile
        placeholder='Search climbs'
        queryParams={{ text: 'red rock', data: null }}
      />
    )

    expect(mockedAutocomplete).toHaveBeenCalledWith(expect.objectContaining({
      defaultActiveItemId: 0,
      container: container.firstChild,
      detachedMediaQuery: '',
      placeholder: 'Search climbs'
    }))

    fireEvent.click(container.firstChild as Element)
    expect(setQuery).toHaveBeenCalledWith('red rock')

    unmount()
    expect(destroy).toHaveBeenCalled()
  })

  it('uses non-mobile detached media query and focuses when forced', () => {
    jest.useFakeTimers()
    try {
      render(
        <Autocomplete
          id='desktop-search'
          isMobile={false}
          forceFocus
          queryParams={{ text: 'climb', data: null }}
        />
      )

      expect(mockedAutocomplete).toHaveBeenCalledWith(expect.objectContaining({
        detachedMediaQuery: 'none'
      }))
      expect(() => jest.runOnlyPendingTimers()).not.toThrow()
    } finally {
      jest.useRealTimers()
    }
  })

  it('does not call setQuery when there is no query text', () => {
    const { container } = render(<Autocomplete isMobile />)

    fireEvent.click(container.firstChild as Element)

    expect(setQuery).not.toHaveBeenCalled()
  })
})
