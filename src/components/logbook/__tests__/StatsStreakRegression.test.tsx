import { TickType } from '../../../js/types'
import { calculateLongestStreak } from '../Stats'

const atNoon = (year: number, monthIndex: number, day: number): number =>
  new Date(year, monthIndex, day, 12).getTime()

function makeTick (id: string, dateClimbed: number): TickType {
  return { _id: id, dateClimbed } as unknown as TickType
}

describe('calculateLongestStreak ending-on-latest regression (#1507)', () => {
  it('returns null for an empty list', () => {
    expect(calculateLongestStreak([])).toBeNull()
  })

  it('counts a single tick as a one-day streak', () => {
    expect(calculateLongestStreak([makeTick('1', atNoon(2026, 11, 10))])).toBe(1)
  })

  it('counts streaks that end on the latest tick', () => {
    expect(calculateLongestStreak([
      makeTick('1', atNoon(2026, 11, 10)),
      makeTick('2', atNoon(2026, 11, 11))
    ])).toBe(2)

    expect(calculateLongestStreak([
      makeTick('1', atNoon(2026, 11, 10)),
      makeTick('2', atNoon(2026, 11, 11)),
      makeTick('3', atNoon(2026, 11, 12))
    ])).toBe(3)
  })

  it('preserves streaks separated by gaps and groups multiple ticks per day', () => {
    expect(calculateLongestStreak([
      makeTick('1', atNoon(2026, 11, 10)),
      makeTick('2', atNoon(2026, 11, 11)),
      makeTick('3', atNoon(2026, 11, 13)),
      makeTick('4', atNoon(2026, 11, 14)),
      makeTick('5', atNoon(2026, 11, 15))
    ])).toBe(3)

    expect(calculateLongestStreak([
      makeTick('1', atNoon(2026, 11, 10)),
      makeTick('2', atNoon(2026, 11, 10)),
      makeTick('3', atNoon(2026, 11, 11))
    ])).toBe(2)
  })
})
