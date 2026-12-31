import type { TickType } from './types'

export const NO_DATE_LABEL = 'No date'

/**
 * Convert the date input's YYYY-MM-DD value to a local Date.
 * A cleared input means the climber does not know the date.
 */
export const parseTickDateInput = (value: string): Date | null =>
  value.trim() === '' ? null : new Date(Date.parse(`${value}T00:00:00`))

export const isValidTickDate = (value: number | null | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value) && !Number.isNaN(new Date(value).getTime())

/**
 * Format a stored tick timestamp as YYYY-MM-DD for an `<input type="date" />`.
 * Returns an empty string for undated ticks (`null` / `undefined` / invalid).
 */
export const formatTickDateInput = (value: number | null | undefined): string => {
  if (!isValidTickDate(value)) return ''
  const date = new Date(value)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export type DatedTick = TickType & { dateClimbed: number }

export const isDatedTick = (tick: TickType): tick is DatedTick => isValidTickDate(tick.dateClimbed)

export const formatTickDate = (value: number | null | undefined): string => {
  if (!isValidTickDate(value)) return NO_DATE_LABEL
  return new Date(value).toLocaleDateString()
}

/** Sort dated ticks newest first, keeping undated ticks at the end. */
export const sortTicksByDateDesc = (ticks: TickType[]): TickType[] =>
  [...ticks].sort((a, b) => {
    const aDate = isValidTickDate(a.dateClimbed) ? a.dateClimbed : null
    const bDate = isValidTickDate(b.dateClimbed) ? b.dateClimbed : null
    if (aDate == null && bDate == null) return 0
    if (aDate == null) return 1
    if (bDate == null) return -1
    return bDate - aDate
  })

/** Sort dated ticks oldest first, keeping undated ticks at the end. */
export const sortTicksByDateAsc = (ticks: TickType[]): TickType[] =>
  [...ticks].sort((a, b) => {
    const aDate = isValidTickDate(a.dateClimbed) ? a.dateClimbed : null
    const bDate = isValidTickDate(b.dateClimbed) ? b.dateClimbed : null
    if (aDate == null && bDate == null) return 0
    if (aDate == null) return 1
    if (bDate == null) return -1
    return aDate - bDate
  })
