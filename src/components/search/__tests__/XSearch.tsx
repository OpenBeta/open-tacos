import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { FC } from 'react'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// See TypesenseClient/__mocks__/TypesenseClient.tsx for mock data
jest.mock('../../../js/typesense/TypesenseClient')

jest.mock('../../../js/mapbox/MapboxClient')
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

test('XSearch triggers popup window', async () => {
  const user = userEvent.setup()
  const multiSearchFn = jest.spyOn(mockTypesenseClient, 'multiSearch')

  mockUseQuery.mockReturnValue({
    loading: false,
    cragNear: [{
      _id: 1,
      count: 5
    }]
  })

  const placeholderTxt = 'climbsearch'

  render(<XSearch placeholder={placeholderTxt} />)

  // `getByPlaceholderText()` is a bit fragile, but I haven't found a better
  // way to get the input element
  await user.type(screen.getByPlaceholderText(placeholderTxt), 'res{backspace}d')

  // The search functions will get called n times the number of keystrokes + 2
  // '2' extra renderings are due to empty query being sent to the search functions
  expect(multiSearchFn).toBeCalledTimes(7)

  // Important - we need to wait for the popup result panel to appear
  await waitFor(() => {
    expect(screen.getAllByText(/red rock/i)).not.toBeNull()
  })

  // Todo:
  // - add more data to the mocked `TypesenseClient` module
  // - verify all sections are rendered
  // screen.debug() // uncomment to see the DOM
})

test('the detached Spanish panel keeps catalog names and grades intact', async () => {
  render(<XSearch />, 'es')
  await userEvent.setup().type(screen.getByPlaceholderText(/Prueba con/), 'red')
  expect(await screen.findByRole('heading', { name: 'Vías' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Zonas' })).toBeInTheDocument()
  expect(screen.getAllByRole('link', { name: 'Añadir' })[0]).toHaveAttribute('href', '/es/edit')
  expect(screen.getByText('Red Rock')).toBeInTheDocument()
  expect(screen.getByText('5.4')).toBeInTheDocument()
})

test('the Spanish search panel translates area and first ascent labels', async () => {
  mockTypesenseClient.multiSearch.mockReturnValue({
    climbs: [],
    areas: [{ name: 'Canada', pathTokens: ['Canada'] }],
    fa: [{ climbName: 'Red Rock', areaNames: ['Utah'], fa: 'A. Rivera' }]
  })
  render(<XSearch />, 'es')
  await userEvent.setup().type(screen.getByPlaceholderText(/Prueba con/), 'red')
  expect(await screen.findByText('país')).toBeInTheDocument()
  expect(screen.getByText('Primera ascensión:')).toHaveTextContent('A. Rivera')
  expect(screen.getByText('Sin resultados en Vías')).toBeInTheDocument()
})
