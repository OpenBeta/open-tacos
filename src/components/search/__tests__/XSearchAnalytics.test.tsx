import { render } from '@testing-library/react'
import { Autocomplete2 } from '../Autocomplete2'
import XSearch, { XSearchMinimal, XSearchMobile } from '../XSearch'
import { trackEvent } from '../../../js/analytics/posthog'

jest.mock('next/navigation', () => require('../../../../__mocks__/next/router'))
jest.mock('../Autocomplete2', () => ({ Autocomplete2: jest.fn(() => null) }))
jest.mock('../sources', () => ({ xsearchTypesense: jest.fn() }))
jest.mock('../../../js/analytics/posthog', () => ({ trackEvent: jest.fn() }))

const mockedAutocomplete2 = Autocomplete2 as jest.Mock
const mockedTrackEvent = trackEvent as jest.Mock

function expectSearchOpened (Component: () => JSX.Element, variant: string): void {
  mockedAutocomplete2.mockClear()
  mockedTrackEvent.mockClear()

  render(<Component />)
  expect(mockedAutocomplete2).toHaveBeenCalledTimes(1)
  const { onOpen } = mockedAutocomplete2.mock.calls[0][0]
  expect(onOpen).toEqual(expect.any(Function))

  onOpen()
  expect(mockedTrackEvent).toHaveBeenCalledWith('search_opened', { variant })
}

describe('XSearch analytics', () => {
  it('tracks XSearch opens', () => {
    expectSearchOpened(XSearch, 'XSearch')
  })

  it('tracks XSearchMinimal opens', () => {
    expectSearchOpened(XSearchMinimal, 'XSearchMinimal')
  })

  it('tracks XSearchMobile opens', () => {
    expectSearchOpened(XSearchMobile, 'XSearchMobile')
  })
})
