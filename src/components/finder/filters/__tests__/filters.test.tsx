import { fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { YDS_DEFS } from '../../../ui/YDSRangeSlider'
import { BOULDER_DEFS } from '../../../ui/BoulderRangeSlider'
import { actions, cragFiltersStore } from '../../../../js/stores'
import YDSFilter from '../YDSFilter'
import BoulderRangeFilter from '../BoulderRangeFilter'
import DisciplineFilter from '../DisciplineFilter'
import RadiusFilter from '../RadiusFilter'
import DesktopFilterBar from '../DesktopFilterBar'
import MobileFilters from '../MobileFilterBar'

jest.mock('../../../../js/stores', () => {
  const filters = {
    updateFreeRange: jest.fn(),
    updateBoulderRange: jest.fn(),
    updateClimbTypes: jest.fn(),
    updateRadius: jest.fn()
  }
  const cragFiltersStore = {
    use: {
      freeRange: jest.fn(() => [4, 8]),
      boulderRange: jest.fn(() => [0, 4]),
      radius: jest.fn(() => ({ rangeMeters: [0, 48000], rangeIndices: [0, 1] }))
    },
    get: {
      displayFreeRange: jest.fn(() => ['5.6', '5.10']),
      displayBoulderRange: jest.fn(() => ['V-easy', 'V3'])
    },
    useStore: jest.fn(() => ({ trad: true, sport: true, tr: false, boulder: true }))
  }
  return { cragFiltersStore, actions: { filters } }
})

jest.mock('../../../ui/FilterPopover', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    __esModule: true,
    default: ({ label, children, minMax, onApply }: any) =>
      React.createElement(
        'div',
        { 'data-testid': 'filter-popover' },
        React.createElement('span', null, label),
        minMax,
        children,
        React.createElement('button', { type: 'button', onClick: onApply }, 'Apply')
      ),
    MinMax: ({ min, max }: { min: string, max: string }) =>
      React.createElement('div', { 'data-testid': 'minmax' }, `${min} - ${max}`)
  }
})

jest.mock('../../../ui/YDSRangeSlider', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const actual = jest.requireActual('../../../ui/YDSRangeSlider')
  return {
    ...actual,
    __esModule: true,
    default: ({ onChange, defaultValue }: any) =>
      React.createElement(
        'button',
        {
          type: 'button',
          'data-testid': 'yds-slider',
          'data-default': defaultValue.join(','),
          onClick: () => onChange([0, 2])
        },
        'YDS slider'
      )
  }
})

jest.mock('../../../ui/BoulderRangeSlider', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const actual = jest.requireActual('../../../ui/BoulderRangeSlider')
  return {
    ...actual,
    __esModule: true,
    default: ({ onChange, defaultValue }: any) =>
      React.createElement(
        'button',
        {
          type: 'button',
          'data-testid': 'boulder-slider',
          'data-default': defaultValue.join(','),
          onClick: () => onChange([1, 3])
        },
        'Boulder slider'
      )
  }
})

jest.mock('../../../ui/RadiusRangeSlider', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const actual = jest.requireActual('../../../ui/RadiusRangeSlider')
  return {
    ...actual,
    __esModule: true,
    RadiusRangeSlider: ({ onChange, defaultValue }: any) =>
      React.createElement(
        'button',
        {
          type: 'button',
          'data-testid': 'radius-slider',
          'data-default': defaultValue.join(','),
          onClick: () => onChange({ rangeMeters: [0, 96000], rangeIndices: [0, 2] })
        },
        'Radius slider'
      )
  }
})

jest.mock('../../../DisciplineGroup', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    __esModule: true,
    default: ({ climbTypes, setClimbTypes }: any) =>
      React.createElement(
        'div',
        { 'data-testid': 'discipline-group' },
        React.createElement(
          'button',
          {
            type: 'button',
            onClick: () => setClimbTypes({ ...climbTypes, sport: !(climbTypes.sport === true) })
          },
          'Toggle Sport'
        ),
        React.createElement('span', { 'data-testid': 'discipline-state' }, JSON.stringify(climbTypes))
      )
  }
})

const mockedStore = cragFiltersStore as unknown as {
  use: {
    freeRange: jest.Mock
    boulderRange: jest.Mock
    radius: jest.Mock
  }
  get: {
    displayFreeRange: jest.Mock
    displayBoulderRange: jest.Mock
  }
  useStore: jest.Mock
}
const mockedActions = actions as unknown as {
  filters: {
    updateFreeRange: jest.Mock
    updateBoulderRange: jest.Mock
    updateClimbTypes: jest.Mock
    updateRadius: jest.Mock
  }
}

describe('finder filter components', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedStore.use.freeRange.mockReturnValue([4, 8])
    mockedStore.use.boulderRange.mockReturnValue([0, 4])
    mockedStore.use.radius.mockReturnValue({ rangeMeters: [0, 48000], rangeIndices: [0, 1] })
    mockedStore.get.displayFreeRange.mockReturnValue(['5.6', '5.10'])
    mockedStore.get.displayBoulderRange.mockReturnValue(['V-easy', 'V3'])
    mockedStore.useStore.mockReturnValue({ trad: true, sport: true, tr: false, boulder: true })
    mockedActions.filters.updateRadius.mockResolvedValue(undefined)
  })

  it('YDSFilter displays the stored range and applies a changed range', () => {
    render(<YDSFilter isMobile={false} />)

    expect(screen.getAllByText('5.6 - 5.10').length).toBeGreaterThan(0)
    expect(screen.getByTestId('minmax')).toHaveTextContent(`${YDS_DEFS[4].label} - ${YDS_DEFS[8].label}`)
    expect(screen.getByTestId('yds-slider')).toHaveAttribute('data-default', '4,8')

    fireEvent.click(screen.getByTestId('yds-slider'))
    expect(screen.getByTestId('minmax')).toHaveTextContent(`${YDS_DEFS[0].label} - ${YDS_DEFS[2].label}`)
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))

    expect(mockedActions.filters.updateFreeRange).toHaveBeenCalledWith([0, 2])
  })

  it('BoulderRangeFilter displays the stored range and applies a changed range', () => {
    render(<BoulderRangeFilter isMobile={false} />)

    expect(screen.getAllByText('V-easy - V3').length).toBeGreaterThan(0)
    expect(screen.getByTestId('minmax')).toHaveTextContent(`${BOULDER_DEFS[0].label} - ${BOULDER_DEFS[4].label}`)
    expect(screen.getByTestId('boulder-slider')).toHaveAttribute('data-default', '0,4')

    fireEvent.click(screen.getByTestId('boulder-slider'))
    expect(screen.getByTestId('minmax')).toHaveTextContent(`${BOULDER_DEFS[1].label} - ${BOULDER_DEFS[3].label}`)
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))

    expect(mockedActions.filters.updateBoulderRange).toHaveBeenCalledWith([1, 3])
  })

  it('DisciplineFilter toggles disciplines and applies selected types', () => {
    render(<DisciplineFilter isMobile={false} />)

    expect(screen.getByText('Types')).toBeInTheDocument()
    expect(JSON.parse(screen.getByTestId('discipline-state').textContent ?? '')).toEqual({
      trad: true,
      sport: true,
      tr: false,
      bouldering: true
    })

    fireEvent.click(screen.getByRole('button', { name: 'Toggle Sport' }))
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))

    expect(mockedActions.filters.updateClimbTypes).toHaveBeenCalledWith({
      trad: true,
      sport: false,
      tr: false,
      bouldering: true
    })
  })

  it('RadiusFilter displays the radius and awaits applying a changed range', async () => {
    render(<RadiusFilter isMobile={false} />)

    expect(screen.getByText('Within 30 miles')).toBeInTheDocument()
    expect(screen.getByTestId('radius-slider')).toHaveAttribute('data-default', '0,1')
    fireEvent.click(screen.getByTestId('radius-slider'))
    expect(screen.getByTestId('minmax')).toHaveTextContent('Center - 60 miles')

    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))

    await waitFor(() => {
      expect(mockedActions.filters.updateRadius).toHaveBeenCalledWith({
        rangeMeters: [0, 96000],
        rangeIndices: [0, 2]
      })
    })
  })

  it('renders desktop and mobile filter bars with all four filters', () => {
    const desktop = render(<DesktopFilterBar />)
    expect(desktop.container.firstChild).toHaveClass('bg-slate-800')
    expect(screen.getAllByRole('button', { name: 'Apply' })).toHaveLength(4)
    desktop.unmount()

    const mobile = render(<MobileFilters />)
    expect(mobile.container.firstChild).toHaveClass('px-4')
    expect(screen.getAllByRole('button', { name: 'Apply' })).toHaveLength(4)
  })
})
