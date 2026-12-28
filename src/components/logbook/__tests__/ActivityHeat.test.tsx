import { screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import userEvent from '@testing-library/user-event'
import { TickType } from '../../../js/types'
import ActivityHeat, { tickFormatScoreToYdsVscale } from '../ActivityHeat'

function makeTick (id: string, date: Date): TickType {
  return { _id: id, dateClimbed: date.getTime() } as unknown as TickType
}

describe('ActivityHeat', () => {
  it('renders an empty component when tickList is null', () => {
    const { container } = render(<ActivityHeat tickList={null as unknown as TickType[]} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing when no ticks have valid dates', () => {
    const undated = [{ _id: 'undated', dateClimbed: null }] as unknown as TickType[]
    const { container } = render(<ActivityHeat tickList={undated} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('ignores undated ticks when building years', () => {
    const undated = { _id: 'undated', dateClimbed: null } as unknown as TickType
    const ticks = [
      makeTick('1', new Date(2025, 5, 2, 12)),
      undated,
      makeTick('2', new Date(2026, 5, 1, 12))
    ]

    render(<ActivityHeat tickList={ticks} />)

    expect(screen.getByRole('button', { name: '2026' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2025' })).toBeInTheDocument()
  })

  it('renders years and switches the active year', async () => {
    const ticks = [
      makeTick('1', new Date(2025, 5, 2, 12)),
      makeTick('2', new Date(2026, 5, 1, 12)),
      makeTick('3', new Date(2026, 5, 3, 12))
    ]
    const user = userEvent.setup()

    render(<ActivityHeat tickList={ticks} />)

    expect(screen.getByRole('heading', { name: 'Activity' })).toBeInTheDocument()
    const currentYear = screen.getByRole('button', { name: '2026' })
    const previousYear = screen.getByRole('button', { name: '2025' })
    expect(currentYear).toHaveClass('btn-solid')
    expect(previousYear).toHaveClass('btn-ghost')

    await user.click(previousYear)

    expect(screen.getByRole('button', { name: '2025' })).toHaveClass('btn-solid')
    expect(screen.getByRole('button', { name: '2026' })).toHaveClass('btn-ghost')
  })
})

describe('ActivityHeat date tick formatter', () => {
  it('returns an empty string for null values', () => {
    expect(tickFormatScoreToYdsVscale(null as unknown as string)).toBe('')
  })

  it('shows the month only for Mondays in the first week of the month', () => {
    const firstMonday = new Date(2026, 5, 1, 12) // June 1, 2026 is a Monday
    const laterMonday = new Date(2026, 5, 8, 12)
    const nonMonday = new Date(2026, 5, 2, 12)

    expect(tickFormatScoreToYdsVscale(firstMonday as unknown as string)).toBe('Jun')
    expect(tickFormatScoreToYdsVscale(laterMonday as unknown as string)).toBe('')
    expect(tickFormatScoreToYdsVscale(nonMonday as unknown as string)).toBe('')
  })
})
