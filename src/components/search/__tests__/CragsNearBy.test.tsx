import { render, screen } from '@testing-library/react'
import { CragDensity, LABELS } from '../CragsNearBy'

jest.mock('../../../js/graphql/Client', () => ({
  graphqlClient: {}
}))

describe('CragDensity', () => {
  it('renders crag counts with their distance labels', () => {
    render(
      <CragDensity
        crags={[
          { _id: '0', count: 2 },
          { _id: '48', count: 5 },
          { _id: '160', count: 1 },
          { _id: 'theRest', count: 3 }
        ]}
      />
    )

    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText(LABELS[0].label)).toBeInTheDocument()
    expect(screen.getByText(LABELS[48].label)).toBeInTheDocument()
    expect(screen.getByText(LABELS[160].label)).toBeInTheDocument()
    expect(screen.getByText(LABELS.theRest.label)).toBeInTheDocument()
  })
})
