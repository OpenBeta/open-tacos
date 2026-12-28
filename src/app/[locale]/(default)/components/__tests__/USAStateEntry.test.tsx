import React from 'react'
import { screen, fireEvent } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { USAStateEntry, ToCAreaSummary } from '../USAStateEntry'
import { DEFAULT_MAX_AREAS_PER_STATE } from '@/js/graphql/usaTableOfContent'

const createAreas = (count: number): ToCAreaSummary[] =>
  Array.from({ length: count }, (_, index) => ({
    uuid: `area-${index + 1}`,
    areaName: `Area ${index + 1}`
  }))

describe('<USAStateEntry />', () => {
  it('shows top 5 areas by default and toggles hidden areas on click', () => {
    const areas = createAreas(13)
    render(
      <USAStateEntry
        name='California'
        uuid='california-uuid'
        totalClimbs={1000}
        areas={areas}
      />
    )

    for (let i = 1; i <= DEFAULT_MAX_AREAS_PER_STATE; i++) {
      expect(screen.getByText(`Area ${i}`)).toBeInTheDocument()
    }
    expect(screen.queryByText('Area 6')).not.toBeInTheDocument()
    expect(screen.queryByText('Area 13')).not.toBeInTheDocument()

    const showAllButton = screen.getByRole('button', { name: 'Show all (+8)' })
    expect(showAllButton).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(showAllButton)

    for (let i = 1; i <= 13; i++) {
      expect(screen.getByText(`Area ${i}`)).toBeInTheDocument()
    }

    const showFewerButton = screen.getByRole('button', { name: 'Show fewer' })
    expect(showFewerButton).toHaveAttribute('aria-expanded', 'true')

    fireEvent.click(showFewerButton)

    expect(screen.queryByText('Area 6')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show all (+8)' })).toBeInTheDocument()
  })

  it('does not render toggle when areas length is at or below limit', () => {
    const areas = createAreas(DEFAULT_MAX_AREAS_PER_STATE)
    render(
      <USAStateEntry
        name='Colorado'
        uuid='colorado-uuid'
        totalClimbs={800}
        areas={areas}
      />
    )

    for (let i = 1; i <= DEFAULT_MAX_AREAS_PER_STATE; i++) {
      expect(screen.getByText(`Area ${i}`)).toBeInTheDocument()
    }
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('respects a custom maxAreasPerState prop', () => {
    const areas = createAreas(5)
    render(
      <USAStateEntry
        name='Utah'
        uuid='utah-uuid'
        totalClimbs={600}
        areas={areas}
        maxAreasPerState={2}
      />
    )

    expect(screen.getByText('Area 1')).toBeInTheDocument()
    expect(screen.getByText('Area 2')).toBeInTheDocument()
    expect(screen.queryByText('Area 3')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Show all (+3)' }))
    expect(screen.getByText('Area 5')).toBeInTheDocument()
  })
})
