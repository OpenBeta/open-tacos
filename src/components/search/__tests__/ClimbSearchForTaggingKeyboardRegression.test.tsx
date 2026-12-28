import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { multiSearch } from '../../../js/typesense/TypesenseClient'
import { EntityType } from '../../../js/types'

jest.mock('../../../js/typesense/TypesenseClient')
jest.mock('../../../js/graphql/Client')
jest.mock('../../../js/mapbox/MapboxClient')

const mockedMultiSearch = multiSearch as jest.Mock

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  configurable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn()
  }))
})

let ClimbSearchForTagging: typeof import('../ClimbSearchForTagging').default

beforeAll(async () => {
  const module = await import('../ClimbSearchForTagging')
  ClimbSearchForTagging = module.default
})

describe('ClimbSearchForTagging keyboard navigation regression (#1191)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedMultiSearch.mockResolvedValue({
      climbs: [{
        type: EntityType.climb,
        id: '175019',
        climbId: '625f2835ebeebbbc783a907f',
        climbName: 'Red Rock',
        climbUUID: '973ebc07-e475-5533-8671-8c4235cb93fc',
        fa: 'First Ascent',
        areaNames: ['US', 'Utah'],
        disciplines: ['trad'],
        grade: '5.4'
      }],
      areas: [],
      fa: []
    })
  })

  it('selects the highlighted climb on Enter without navigating away', async () => {
    const user = userEvent.setup()
    const onSelect = jest.fn()
    render(<ClimbSearchForTagging onSelect={onSelect} />)

    const input = screen.getByPlaceholderText('Climb search')
    await user.type(input, 'red')

    await waitFor(() => {
      expect(screen.getByText('Red Rock')).toBeInTheDocument()
    })

    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    await user.keyboard('{Enter}')

    await waitFor(() => {
      expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({
        climbName: 'Red Rock',
        climbUUID: '973ebc07-e475-5533-8671-8c4235cb93fc'
      }))
    })
    const navigationErrors = errorSpy.mock.calls.filter(args =>
      args.some(arg => String(arg).includes('Not implemented: navigation'))
    )
    expect(navigationErrors).toHaveLength(0)
    errorSpy.mockRestore()
  })
})
