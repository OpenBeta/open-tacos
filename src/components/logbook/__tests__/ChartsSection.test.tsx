import { render } from '@testing-library/react'
import { TickType } from '../../../js/types'
import ChartsSection from '../ChartsSection'
import Stats from '../Stats'
import ActivityHeat from '../ActivityHeat'
import OverviewChart from '../OverviewChart'
import DifficultyPyramid from '../DifficultyPyramid'

jest.mock('../Stats', () => ({ __esModule: true, default: jest.fn(() => null) }))
jest.mock('../ActivityHeat', () => ({ __esModule: true, default: jest.fn(() => null) }))
jest.mock('../OverviewChart', () => ({ __esModule: true, default: jest.fn(() => null) }))
jest.mock('../DifficultyPyramid', () => ({ __esModule: true, default: jest.fn(() => null) }))

const mockedStats = Stats as unknown as jest.Mock
const mockedActivityHeat = ActivityHeat as unknown as jest.Mock
const mockedOverviewChart = OverviewChart as unknown as jest.Mock
const mockedDifficultyPyramid = DifficultyPyramid as unknown as jest.Mock

function makeTick (id: string, dateClimbed: number): TickType {
  return { _id: id, dateClimbed } as unknown as TickType
}

describe('ChartsSection', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('sorts ticks by date and passes them to every logbook chart', () => {
    const later = makeTick('later', 200)
    const earlier = makeTick('earlier', 100)
    const ticks = [later, earlier]

    const { container } = render(<ChartsSection tickList={ticks} />)

    expect(container.querySelector('section')).toBeInTheDocument()
    const sorted = [earlier, later]
    for (const mock of [mockedStats, mockedActivityHeat, mockedOverviewChart, mockedDifficultyPyramid]) {
      expect(mock.mock.calls[0][0]).toEqual({ tickList: sorted })
    }
  })

  it('does not mutate input and only gives dated ticks to date-based charts', () => {
    const undated = { _id: 'undated', dateClimbed: null } as unknown as TickType
    const later = makeTick('later', 200)
    const earlier = makeTick('earlier', 100)
    const ticks = [undated, later, earlier]

    render(<ChartsSection tickList={ticks} />)

    expect(ticks.map(t => t._id)).toEqual(['undated', 'later', 'earlier'])
    expect(mockedStats.mock.calls[0][0].tickList.map((t: TickType) => t._id)).toEqual(['earlier', 'later', 'undated'])
    expect(mockedActivityHeat.mock.calls[0][0].tickList.map((t: TickType) => t._id)).toEqual(['earlier', 'later'])
    expect(mockedOverviewChart.mock.calls[0][0].tickList.map((t: TickType) => t._id)).toEqual(['earlier', 'later'])
    expect(mockedDifficultyPyramid.mock.calls[0][0].tickList.map((t: TickType) => t._id)).toEqual(['earlier', 'later', 'undated'])
  })
})
