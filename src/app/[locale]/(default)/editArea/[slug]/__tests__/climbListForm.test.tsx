import { screen } from '@testing-library/react'
import { renderWithIntl as render } from '@/tests/renderWithIntl'
import { ClimbList, ClimbRow } from '../general/components/climb/ClimbListForm'

jest.mock('../../../../../../js/grades/Grade', () => ({
  __esModule: true,
  default: class Grade {
    toString (): string {
      return '5.10a'
    }
  }
}))
jest.mock('../manageClimbs/components/ClimbListMiniToolbar', () => ({
  ClimbListMiniToolbar: ({ parentAreaId, climbId, climbName }: { parentAreaId: string, climbId: string, climbName: string }) => (
    <div
      data-testid={`mini-toolbar-${climbId}`}
      data-parent-area-id={parentAreaId}
      data-climb-name={climbName}
    />
  )
}))

const areaMetadata: any = { areaId: 'area-1', isBoulder: false }

function makeClimb (id: string, name: string, leftRightIndex: number, type: any = { sport: true }): any {
  return {
    id,
    name,
    type,
    grades: {},
    metadata: { leftRightIndex }
  }
}

const climbs = [
  makeClimb('c2', 'Middle Route', 1, { sport: true }),
  makeClimb('c3', 'Right Route', 2, {}),
  makeClimb('c1', 'Left Route', 0, { trad: true })
]

describe('ClimbListForm', () => {
  it('renders empty-state CTAs for edit and public modes', () => {
    const { rerender } = render(
      <ClimbList gradeContext={'US' as any} climbs={[]} areaMetadata={areaMetadata} editMode={false} />
    )
    expect(screen.getByText(/No climbs found/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Add Climbs' })).toHaveAttribute(
      'href',
      '/editArea/area-1/manageClimbs'
    )

    rerender(
      <ClimbList gradeContext={'US' as any} climbs={[]} areaMetadata={areaMetadata} editMode />
    )
    expect(screen.getByText(/No climbs found\.\s+Use the form below to add new climbs\./)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Add Climbs' })).not.toBeInTheDocument()
  })

  it('renders sorted climb rows, grades, disciplines and links', () => {
    const { container } = render(
      <ClimbList gradeContext={'US' as any} climbs={climbs} areaMetadata={areaMetadata} editMode={false} />
    )

    const items = container.querySelectorAll('ol > li')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('Left Route')
    expect(items[1]).toHaveTextContent('Middle Route')
    expect(items[2]).toHaveTextContent('Right Route')
    expect(container.querySelector('ol')).toHaveClass('block', 'max-w-sm', 'divide-y', 'divide-base-200')

    const leftLink = screen.getByText('Left Route').closest('a')
    expect(leftLink).toHaveAttribute('href', '/climb/c1/left-route')
    expect(screen.getByText('Middle Route').closest('a')).toHaveAttribute('href', '/climb/c2/middle-route')
    expect(screen.getByText('Right Route').closest('a')).toHaveAttribute('href', '/climb/c3/right-route')

    expect(screen.getAllByText('5.10a')).toHaveLength(3)
    expect(screen.getByText('Disciplines not set')).toHaveClass('italic', 'text-error')
    expect(items[0].querySelector('.bg-neutral')).toBeInTheDocument()
    expect(items[1].querySelector('.bg-sport-climb-cue')).toBeInTheDocument()
    expect(screen.queryByTestId(/mini-toolbar/)).not.toBeInTheDocument()
  })

  it('highlights the active route page and omits its link', () => {
    const { container } = render(
      <ClimbList
        gradeContext={'US' as any}
        climbs={climbs}
        areaMetadata={areaMetadata}
        editMode={false}
        routePageId='c2'
      />
    )

    expect(screen.getByText('Middle Route').closest('a')).toBeNull()
    expect(screen.getByText('Left Route').closest('a')).toHaveAttribute('href', '/climb/c1/left-route')
    expect(screen.getByText('Middle Route').closest('li')).toHaveClass('opacity-50')
    expect(container.querySelector('ol')).toHaveAttribute('class', '')
  })

  it('renders five or more climbs as a three-column table and edit toolbars', () => {
    const manyClimbs = [
      ...climbs,
      makeClimb('c4', 'Fourth Route', 3),
      makeClimb('c5', 'Fifth Route', 4)
    ]
    const { container } = render(
      <ClimbList gradeContext={'US' as any} climbs={manyClimbs} areaMetadata={areaMetadata} editMode />
    )

    expect(container.querySelector('ol')).toHaveClass('three-column-table', 'divide-y', 'divide-base-200')
    expect(screen.getByTestId('mini-toolbar-c1')).toHaveAttribute('data-parent-area-id', 'area-1')
    expect(screen.getByTestId('mini-toolbar-c1')).toHaveAttribute('data-climb-name', 'Left Route')
    expect(screen.getAllByTestId(/mini-toolbar/)).toHaveLength(5)
    expect(screen.getByText('Left Route').closest('li')?.querySelector('.card')).toBeInTheDocument()
  })

  it('decodes HTML entities in climb names, links, and edit toolbars', () => {
    render(
      <ClimbList
        gradeContext={'US' as any}
        climbs={[makeClimb('c1', 'Route &amp; More', 0)]}
        areaMetadata={areaMetadata}
        editMode
      />
    )

    expect(screen.getByText('Route & More')).toBeInTheDocument()
    expect(screen.getByText('Route & More').closest('a')).toHaveAttribute('href', '/climb/c1/route-and-more')
    expect(screen.getByTestId('mini-toolbar-c1')).toHaveAttribute('data-climb-name', 'Route & More')
  })

  it('renders a standalone ClimbRow', () => {
    const { rerender } = render(
      <ul>
        <ClimbRow
          {...makeClimb('c1', 'Solo Route', 0)}
          index={1}
          gradeContext={'US' as any}
          areaMetadata={areaMetadata}
          isThisRoute={false}
        />
      </ul>
    )
    expect(screen.getByText('Solo Route')).toBeInTheDocument()
    expect(screen.queryByTestId(/mini-toolbar/)).not.toBeInTheDocument()

    rerender(
      <ul>
        <ClimbRow
          {...makeClimb('c1', 'Solo Route', 0)}
          index={1}
          gradeContext={'US' as any}
          areaMetadata={areaMetadata}
          editMode
          isThisRoute
        />
      </ul>
    )
    expect(screen.getByTestId('mini-toolbar-c1')).toBeInTheDocument()
    expect(screen.getByText('Solo Route').closest('a')).toBeNull()
  })
})
