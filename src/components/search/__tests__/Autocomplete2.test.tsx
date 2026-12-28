import { render } from '@testing-library/react'
import { autocomplete } from '@algolia/autocomplete-js'
import { Autocomplete2 } from '../Autocomplete2'

jest.mock('@algolia/autocomplete-js', () => ({
  autocomplete: jest.fn()
}))

const mockedAutocomplete = autocomplete as jest.Mock

describe('Autocomplete2 onOpen callback', () => {
  let destroy: jest.Mock
  let setIsOpen: jest.Mock

  beforeEach(() => {
    destroy = jest.fn()
    setIsOpen = jest.fn()
    mockedAutocomplete.mockReset().mockReturnValue({ destroy, setIsOpen })
  })

  it('fires onOpen only when the panel transitions from closed to open', () => {
    const onOpen = jest.fn()
    const onCancel = jest.fn()

    const { unmount } = render(
      <Autocomplete2 onOpen={onOpen} onCancel={onCancel} />
    )

    expect(mockedAutocomplete).toHaveBeenCalledTimes(1)
    const { onStateChange } = mockedAutocomplete.mock.calls[0][0]

    onStateChange({ prevState: { isOpen: false }, state: { isOpen: true } })
    expect(onOpen).toHaveBeenCalledTimes(1)
    expect(onCancel).not.toHaveBeenCalled()

    onStateChange({ prevState: { isOpen: true }, state: { isOpen: true } })
    expect(onOpen).toHaveBeenCalledTimes(1)

    onStateChange({ prevState: { isOpen: true }, state: { isOpen: false } })
    expect(onCancel).toHaveBeenCalledTimes(1)

    onStateChange({ prevState: { isOpen: false }, state: { isOpen: false } })
    expect(onOpen).toHaveBeenCalledTimes(1)

    unmount()
    expect(destroy).toHaveBeenCalled()
  })
})
