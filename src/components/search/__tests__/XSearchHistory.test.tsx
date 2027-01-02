import { FC } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { addRecentSearch, getRecentSearches } from '../searchHistory'

// See src/js/typesense/__mocks__/TypesenseClient.ts for mock data
jest.mock('../../../js/typesense/TypesenseClient')

jest.mock('../../../js/graphql/Client')
jest.mock('next/navigation', () => require('../../../../__mocks__/next/router'))

const mockTypesenseClient = jest.requireMock('../../../js/typesense/TypesenseClient')

const mockUseQuery = jest.fn()

jest.mock('@apollo/client', () => ({
  useQuery: mockUseQuery,
  gql: jest.fn()
}))

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // deprecated
    removeListener: jest.fn(), // deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn()
  }))
})

let XSearch: FC<{ placeholder?: string }>
beforeAll(async () => {
  // why async import?  see https://github.com/facebook/jest/issues/10025#issuecomment-716789840
  const module = await import('../XSearch')
  XSearch = module.default
})

describe('XSearch recent search history (#1588)', () => {
  beforeEach(() => {
    window.localStorage.clear()
    jest.clearAllMocks()
    mockUseQuery.mockReturnValue({
      loading: false,
      cragNear: [{
        _id: 1,
        count: 5
      }]
    })
  })

  it('shows recent searches when the input is focused and empty', async () => {
    addRecentSearch('red rock')
    addRecentSearch('cat in the hat')

    const user = userEvent.setup()
    render(<XSearch placeholder='climbsearch' />)

    await user.click(screen.getByPlaceholderText('climbsearch'))

    await waitFor(() => {
      expect(screen.getByText('Recent searches')).toBeInTheDocument()
    })
    expect(screen.getByText('cat in the hat')).toBeInTheDocument()
    expect(screen.getByText('red rock')).toBeInTheDocument()
  })

  it('does not show the history panel when there is no history', async () => {
    const user = userEvent.setup()
    render(<XSearch placeholder='climbsearch' />)

    await user.click(screen.getByPlaceholderText('climbsearch'))

    await waitFor(() => {
      expect(screen.queryByText('Recent searches')).not.toBeInTheDocument()
    })
  })

  it('clicking a recent search runs that search', async () => {
    addRecentSearch('red rock')

    const user = userEvent.setup()
    const multiSearchFn = jest.spyOn(mockTypesenseClient, 'multiSearch')
    render(<XSearch placeholder='climbsearch' />)

    await user.click(screen.getByPlaceholderText('climbsearch'))
    await user.click(await screen.findByText('red rock'))

    expect(screen.getByPlaceholderText('climbsearch')).toHaveValue('red rock')
    await waitFor(() => {
      expect(multiSearchFn).toHaveBeenCalledWith('red rock')
    })
  })

  it('clears the history with the clear button', async () => {
    addRecentSearch('red rock')

    const user = userEvent.setup()
    render(<XSearch placeholder='climbsearch' />)

    await user.click(screen.getByPlaceholderText('climbsearch'))
    await user.click(await screen.findByRole('button', { name: /clear history/i }))

    expect(getRecentSearches()).toEqual([])
    await waitFor(() => {
      expect(screen.queryByText('Recent searches')).not.toBeInTheDocument()
    })
  })

  it('records the query when a search result is selected', async () => {
    const user = userEvent.setup()
    render(<XSearch placeholder='climbsearch' />)

    await user.type(screen.getByPlaceholderText('climbsearch'), 'red')
    await user.click(await screen.findByText(/red rock/i))

    expect(getRecentSearches()).toEqual(['red'])
  })

  it('records the query when the form is submitted', async () => {
    const user = userEvent.setup()
    render(<XSearch placeholder='climbsearch' />)

    await user.type(screen.getByPlaceholderText('climbsearch'), 'red rock{Enter}')

    expect(getRecentSearches()).toEqual(['red rock'])
  })

  it('renders no fixed duplicate DOM id when desktop and mobile instances are both mounted', async () => {
    addRecentSearch('red rock')

    const user = userEvent.setup()
    render(
      <>
        <XSearch placeholder='desktop search' />
        <XSearch placeholder='mobile search' />
      </>
    )

    await user.click(screen.getByPlaceholderText('desktop search'))

    expect(await screen.findByText('Recent searches')).toBeInTheDocument()
    // the header template is invoked by Algolia as a plain function, so it
    // cannot use hooks; the heading must not carry the fixed source id
    expect(document.querySelectorAll('#RecentSearches')).toHaveLength(0)
  })
})
