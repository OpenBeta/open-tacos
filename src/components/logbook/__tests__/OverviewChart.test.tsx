import React from 'react'
import { screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { TickType } from '../../../js/types'
import OverviewChart from '../OverviewChart'

jest.mock('recharts', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  const actual = jest.requireActual('recharts')
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactElement<any> }) =>
      React.cloneElement(children, { width: 500, height: 300 }),
    Tooltip: ({ content }: { content?: React.ReactElement<any> }) =>
      content != null
        ? React.cloneElement(content, {
          active: true,
          payload: [
            { value: 45 },
            { value: 40 },
            { value: 50 },
            { value: 42 },
            { value: 3 }
          ]
        })
        : null
  }
})

function makeTick (id: string, date: Date, grade: string): TickType {
  return {
    _id: id,
    dateClimbed: date.getTime(),
    grade
  } as unknown as TickType
}

describe('OverviewChart', () => {
  let consoleWarnSpy: jest.SpyInstance

  beforeEach(() => {
    consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleWarnSpy.mockRestore()
  })

  it('renders nothing for an empty tick list', () => {
    const { container } = render(<OverviewChart tickList={[]} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing when no ticks have valid dates', () => {
    const undated = [{ _id: 'undated', dateClimbed: null }] as unknown as TickType[]
    const { container } = render(<OverviewChart tickList={undated} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('renders the climb history chart and tooltip for mixed route/boulder ticks', () => {
    const ticks = [
      makeTick('1', new Date(2026, 0, 15, 12), '5.10a'),
      makeTick('2', new Date(2026, 0, 20, 12), '5.11a'),
      { _id: 'undated', dateClimbed: null, grade: 'V1' } as unknown as TickType,
      makeTick('3', new Date(2026, 2, 10, 12), 'V3')
    ]

    const { container } = render(<OverviewChart tickList={ticks} />)

    expect(screen.getByRole('heading', { name: 'Climb History' })).toBeInTheDocument()
    expect(screen.getByText(/Total climbs:/)).toBeInTheDocument()
    expect(screen.getByText(/Median:/)).toBeInTheDocument()
    expect(screen.getByText(/Low:/)).toBeInTheDocument()
    expect(screen.getByText(/High:/)).toBeInTheDocument()
    expect(container.querySelector('.recharts-wrapper')).toBeInTheDocument()
  })
})
