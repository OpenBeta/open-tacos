import { screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { TickType } from '../../../js/types'
import Stats, { calculateLongestStreak } from '../Stats'

function makeTick (id: string, dateClimbed: number): TickType {
  return { _id: id, dateClimbed } as unknown as TickType
}

const atNoon = (year: number, monthIndex: number, day: number): number =>
  new Date(year, monthIndex, day, 12).getTime()

describe('calculateLongestStreak', () => {
  it('returns null for an empty list', () => {
    expect(calculateLongestStreak([])).toBeNull()
  })

  it('returns the longest completed streak before a gap', () => {
    const twoDayStreak = [
      makeTick('1', atNoon(2026, 11, 10)),
      makeTick('2', atNoon(2026, 11, 11)),
      makeTick('3', atNoon(2026, 11, 13))
    ]
    expect(calculateLongestStreak(twoDayStreak)).toBe(2)

    const threeDayStreak = [
      makeTick('1', atNoon(2026, 11, 10)),
      makeTick('2', atNoon(2026, 11, 11)),
      makeTick('3', atNoon(2026, 11, 12)),
      makeTick('4', atNoon(2026, 11, 14))
    ]
    expect(calculateLongestStreak(threeDayStreak)).toBe(3)

    const undated = { _id: 'undated', dateClimbed: null } as unknown as TickType
    expect(calculateLongestStreak([...twoDayStreak, undated])).toBe(2)
  })
})

describe('Stats', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 11, 15, 12))
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('renders total sends, time since first tick, climbing days and longest streak', () => {
    const ticks = [
      makeTick('1', atNoon(2026, 11, 10)),
      makeTick('2', atNoon(2026, 11, 11)),
      makeTick('3', atNoon(2026, 11, 13))
    ]

    const { container } = render(<Stats tickList={ticks} />)

    expect(screen.getByText('Total')).toBeInTheDocument()
    expect(screen.getByText('Climbing days')).toBeInTheDocument()
    expect(screen.getByText('Longest streak')).toBeInTheDocument()
    expect(screen.getByText(/since December 10, 2026/)).toBeInTheDocument()
    const values = Array.from(container.querySelectorAll('.stat-value'))
      .map(element => element.textContent)
    expect(values).toEqual(['3', '5 days', '3', '2'])
  })

  it('counts undated ticks in total but omits them from time and streak stats', () => {
    const undated = { _id: 'undated', dateClimbed: null } as unknown as TickType
    const ticks = [
      makeTick('1', atNoon(2026, 11, 10)),
      makeTick('2', atNoon(2026, 11, 11)),
      undated
    ]

    const { container } = render(<Stats tickList={ticks} />)
    const values = Array.from(container.querySelectorAll('.stat-value'))
      .map(element => element.textContent)
    expect(values).toEqual(['3', '5 days', '2', '2'])
  })

  it('renders safely when no ticks have dates', () => {
    const undated = { _id: 'undated', dateClimbed: null } as unknown as TickType
    const { container } = render(<Stats tickList={[undated]} />)
    const values = Array.from(container.querySelectorAll('.stat-value'))
      .map(element => element.textContent)
    expect(values).toEqual(['1', '—', '0', ''])
  })
})
