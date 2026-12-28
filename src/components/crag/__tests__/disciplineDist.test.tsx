import React from 'react'
import { render, screen } from '@testing-library/react'
import DisciplineDistribution from '../disciplineDist'

jest.mock('recharts', () => {
  const React = jest.requireActual<typeof import('react')>('react')
  return {
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) =>
      React.createElement('div', { 'data-testid': 'responsive-container' }, children),
    BarChart: ({ data, children }: { data: Array<{ label: string, value: number }>, children: React.ReactNode }) =>
      React.createElement(
        'div',
        { 'data-testid': 'bar-chart' },
        data.map(item =>
          React.createElement('span', { key: item.label }, `${item.label}:${item.value}`)
        ),
        children
      ),
    XAxis: () => null,
    YAxis: () => null,
    Bar: () => null
  }
})

describe('DisciplineDistribution', () => {
  it('renders counts by discipline and ignores __typename', () => {
    const data = {
      __typename: 'CountByDiscipline',
      sport: { total: 3 },
      trad: { total: 1 }
    }

    render(<DisciplineDistribution data={data as any} />)

    expect(screen.getByTestId('responsive-container')).toBeInTheDocument()
    expect(screen.getByText('sport:3')).toBeInTheDocument()
    expect(screen.getByText('trad:1')).toBeInTheDocument()
    expect(screen.queryByText(/__typename/)).not.toBeInTheDocument()
  })

  it('renders an empty chart for empty data', () => {
    render(<DisciplineDistribution data={{ __typename: 'CountByDiscipline' } as any} />)

    expect(screen.getByTestId('bar-chart')).toBeEmptyDOMElement()
  })
})
