import {
  formatTickDate,
  formatTickDateInput,
  isDatedTick,
  isValidTickDate,
  NO_DATE_LABEL,
  parseTickDateInput,
  sortTicksByDateAsc,
  sortTicksByDateDesc
} from '../tickDate'
import type { TickType } from '../types'

const tick = (id: string, dateClimbed: number | null): TickType => ({
  _id: id,
  dateClimbed
} as unknown as TickType)

describe('tickDate helpers', () => {
  it('parses cleared and filled date inputs', () => {
    expect(parseTickDateInput('')).toBeNull()
    expect(parseTickDateInput('  ')).toBeNull()
    expect(parseTickDateInput('2024-05-06')).toEqual(new Date(2024, 4, 6))
  })

  it('validates and formats dates', () => {
    expect(isValidTickDate(null)).toBe(false)
    expect(isValidTickDate(undefined)).toBe(false)
    expect(isValidTickDate(Number.NaN)).toBe(false)
    expect(isValidTickDate(new Date(2024, 4, 6).getTime())).toBe(true)
    expect(formatTickDate(null)).toBe(NO_DATE_LABEL)
    expect(formatTickDate(undefined)).toBe(NO_DATE_LABEL)
    expect(formatTickDate(Number.NaN)).toBe(NO_DATE_LABEL)
    expect(formatTickDate(new Date(2024, 4, 6).getTime())).toBe(new Date(2024, 4, 6).toLocaleDateString())
  })

  it('formats dates for date inputs and leaves undated ticks blank', () => {
    expect(formatTickDateInput(null)).toBe('')
    expect(formatTickDateInput(undefined)).toBe('')
    expect(formatTickDateInput(Number.NaN)).toBe('')
    expect(formatTickDateInput(new Date(2024, 4, 6).getTime())).toBe('2024-05-06')
  })

  it('identifies dated ticks', () => {
    expect(isDatedTick(tick('dated', 123))).toBe(true)
    expect(isDatedTick(tick('undated', null))).toBe(false)
  })

  it('sorts dated ticks and keeps undated ticks at the end', () => {
    const ticks = [tick('undated', null), tick('old', 100), tick('new', 300), tick('middle', 200)]
    expect(sortTicksByDateDesc(ticks).map(t => t._id)).toEqual(['new', 'middle', 'old', 'undated'])
    expect(sortTicksByDateAsc(ticks).map(t => t._id)).toEqual(['old', 'middle', 'new', 'undated'])
    expect(ticks.map(t => t._id)).toEqual(['undated', 'old', 'new', 'middle'])
  })
})
